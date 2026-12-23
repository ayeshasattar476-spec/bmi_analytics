#include "../include/UserProfile.h"
#include "../include/HealthReport.h"
#include "../include/JsonHelper.h"

#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>

#ifdef _WIN32
    #define _WINSOCK_DEPRECATED_NO_WARNINGS
    #include <winsock2.h>
    #include <ws2tcpip.h>
    #ifdef _MSC_VER
        #pragma comment(lib, "ws2_32.lib")
    #endif
    using SocketType = SOCKET;
    const SocketType INVALID_SOCK = INVALID_SOCKET;
    void closeSocket(SocketType s) { closesocket(s); }
#else
    #include <arpa/inet.h>
    #include <netinet/in.h>
    #include <sys/socket.h>
    #include <unistd.h>
    using SocketType = int;
    const SocketType INVALID_SOCK = -1;
    void closeSocket(SocketType s) { close(s); }
#endif

static std::string buildHttpResponse(int statusCode, const std::string& statusText,
                                     const std::string& contentType, const std::string& body) {
    std::ostringstream res;
    res << "HTTP/1.1 " << statusCode << " " << statusText << "\r\n";
    res << "Content-Type: " << contentType << "\r\n";
    res << "Content-Length: " << body.size() << "\r\n";
    res << "Access-Control-Allow-Origin: *\r\n";
    res << "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n";
    res << "Access-Control-Allow-Headers: Content-Type\r\n";
    res << "Connection: close\r\n\r\n";
    res << body;
    return res.str();
}

static bool readFileContent(const std::string& relativePath, std::string& outContent) {
    const char* prefixes[] = { "", "../", "../../", "frontend/", "../frontend/" };
    for (const char* prefix : prefixes) {
        std::string fullPath = std::string(prefix) + relativePath;
        std::ifstream file(fullPath, std::ios::binary);
        if (file.is_open()) {
            std::ostringstream ss;
            ss << file.rdbuf();
            outContent = ss.str();
            return true;
        }
    }
    return false;
}

static std::string handleApiCalculate(const std::string& body) {
    if (body.empty()) {
        return buildHttpResponse(400, "Bad Request", "application/json",
            "{\"success\":false,\"error\":\"Empty request body.\"}");
    }

    int age = JsonHelper::getInt(body, "age", 0);
    std::string genderStr = JsonHelper::getString(body, "gender", "f");
    char gender = (!genderStr.empty()) ? static_cast<char>(std::tolower(static_cast<unsigned char>(genderStr[0]))) : 'f';
    double height = JsonHelper::getDouble(body, "height", 0.0);
    double weight = JsonHelper::getDouble(body, "weight", 0.0);
    double waist = JsonHelper::getDouble(body, "waist", 0.0);
    double hip = JsonHelper::getDouble(body, "hip", 0.0);
    double neck = JsonHelper::getDouble(body, "neck", 0.0);
    double activityLevel = JsonHelper::getDouble(body, "activityLevel", 1.375);
    bool useAsianCutoffs = JsonHelper::getBool(body, "useAsianCutoffs", false);

    // Create UserProfile object and validate
    UserProfile profile(age, gender, height, weight, waist, hip, neck, activityLevel, useAsianCutoffs);
    if (!profile.isValid()) {
        std::string errJson = "{\"success\":false,\"error\":\"" +
                              JsonHelper::escape(profile.getValidationError()) + "\"}";
        return buildHttpResponse(400, "Bad Request", "application/json", errJson);
    }

    // Create HealthReport object and compute all metrics using OOP calculator classes
    HealthReport report;
    report.generate(profile);

    return buildHttpResponse(200, "OK", "application/json", report.toJson());
}

static void handleClient(SocketType clientSocket) {
    std::string request;
    char buffer[4096];
    int bytesRead = 0;

    // Read headers first
    while ((bytesRead = recv(clientSocket, buffer, sizeof(buffer), 0)) > 0) {
        request.append(buffer, bytesRead);
        if (request.find("\r\n\r\n") != std::string::npos) {
            break;
        }
    }

    if (request.empty()) {
        closeSocket(clientSocket);
        return;
    }

    size_t headerEnd = request.find("\r\n\r\n");
    std::string headers = request.substr(0, headerEnd);
    std::string body = (headerEnd != std::string::npos) ? request.substr(headerEnd + 4) : "";

    // Check Content-Length and read remaining body if needed
    size_t clPos = headers.find("Content-Length:");
    if (clPos == std::string::npos) clPos = headers.find("content-length:");
    if (clPos != std::string::npos) {
        size_t lineEnd = headers.find("\r\n", clPos);
        std::string clStr = headers.substr(clPos + 15, lineEnd - (clPos + 15));
        size_t contentLength = static_cast<size_t>(std::stoul(clStr));
        while (body.size() < contentLength) {
            bytesRead = recv(clientSocket, buffer, sizeof(buffer), 0);
            if (bytesRead <= 0) break;
            body.append(buffer, bytesRead);
        }
    }

    // Parse request line
    std::istringstream reqStream(headers);
    std::string method, path;
    reqStream >> method >> path;

    std::string response;
    if (method == "OPTIONS") {
        response = buildHttpResponse(204, "No Content", "text/plain", "");
    } else if (method == "GET" && path == "/api/health") {
        response = buildHttpResponse(200, "OK", "application/json",
            "{\"status\":\"ok\",\"service\":\"Beyond BMI C++ OOP Backend\"}");
    } else if (method == "POST" && path == "/api/calculate") {
        response = handleApiCalculate(body);
    } else if (method == "GET" && (path == "/" || path == "/index.html")) {
        std::string content;
        if (readFileContent("index.html", content)) {
            response = buildHttpResponse(200, "OK", "text/html; charset=utf-8", content);
        } else {
            response = buildHttpResponse(404, "Not Found", "text/plain", "index.html not found");
        }
    } else if (method == "GET" && path == "/styles.css") {
        std::string content;
        if (readFileContent("styles.css", content)) {
            response = buildHttpResponse(200, "OK", "text/css; charset=utf-8", content);
        } else {
            response = buildHttpResponse(404, "Not Found", "text/plain", "styles.css not found");
        }
    } else if (method == "GET" && path == "/app.js") {
        std::string content;
        if (readFileContent("app.js", content)) {
            response = buildHttpResponse(200, "OK", "application/javascript; charset=utf-8", content);
        } else {
            response = buildHttpResponse(404, "Not Found", "text/plain", "app.js not found");
        }
    } else {
        response = buildHttpResponse(404, "Not Found", "application/json",
            "{\"success\":false,\"error\":\"Endpoint not found\"}");
    }

    send(clientSocket, response.c_str(), static_cast<int>(response.size()), 0);
    closeSocket(clientSocket);
}

int main() {
#ifdef _WIN32
    WSADATA wsaData;
    if (WSAStartup(MAKEWORD(2, 2), &wsaData) != 0) {
        std::cerr << "WSAStartup failed.\n";
        return 1;
    }
#endif

    int port = 8080;
    if (const char* envPort = std::getenv("PORT")) {
        try {
            port = std::stoi(envPort);
        } catch (...) {
            port = 8080;
        }
    }

    SocketType serverSocket = socket(AF_INET, SOCK_STREAM, 0);
    if (serverSocket == INVALID_SOCK) {
        std::cerr << "Failed to create socket.\n";
        return 1;
    }

    int opt = 1;
#ifdef _WIN32
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, reinterpret_cast<const char*>(&opt), sizeof(opt));
#else
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
#endif

    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port = htons(static_cast<uint16_t>(port));

    if (bind(serverSocket, reinterpret_cast<sockaddr*>(&addr), sizeof(addr)) < 0) {
        std::cerr << "Bind failed on port " << port << ".\n";
        closeSocket(serverSocket);
        return 1;
    }

    if (listen(serverSocket, 16) < 0) {
        std::cerr << "Listen failed.\n";
        closeSocket(serverSocket);
        return 1;
    }

    std::cout << "Beyond BMI C++ OOP Backend running on http://localhost:" << port << std::endl;

    while (true) {
        sockaddr_in clientAddr{};
        socklen_t clientLen = sizeof(clientAddr);
        SocketType clientSocket = accept(serverSocket, reinterpret_cast<sockaddr*>(&clientAddr), &clientLen);
        if (clientSocket != INVALID_SOCK) {
            handleClient(clientSocket);
        }
    }

    closeSocket(serverSocket);
#ifdef _WIN32
    WSACleanup();
#endif
    return 0;
}
