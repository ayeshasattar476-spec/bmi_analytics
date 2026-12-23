#ifndef JSON_HELPER_H
#define JSON_HELPER_H

#include <cctype>
#include <string>

/**
 * @class JsonHelper
 * @brief Minimal, dependency-free JSON field extractor for flat API payloads.
 */
class JsonHelper {
private:
    static std::string findValueRaw(const std::string& json, const std::string& key) {
        std::string pattern = "\"" + key + "\"";
        size_t pos = json.find(pattern);
        if (pos == std::string::npos) return "";

        pos = json.find(':', pos + pattern.size());
        if (pos == std::string::npos) return "";
        pos++;

        while (pos < json.size() && std::isspace(static_cast<unsigned char>(json[pos]))) {
            pos++;
        }
        if (pos >= json.size()) return "";

        if (json[pos] == '"') {
            size_t end = json.find('"', pos + 1);
            if (end == std::string::npos) return "";
            return json.substr(pos + 1, end - pos - 1);
        }

        size_t end = pos;
        while (end < json.size() && json[end] != ',' && json[end] != '}' &&
               !std::isspace(static_cast<unsigned char>(json[end]))) {
            end++;
        }
        return json.substr(pos, end - pos);
    }

public:
    static bool hasKey(const std::string& json, const std::string& key) {
        return !findValueRaw(json, key).empty();
    }

    static double getDouble(const std::string& json, const std::string& key, double fallback = 0.0) {
        std::string raw = findValueRaw(json, key);
        if (raw.empty()) return fallback;
        try {
            return std::stod(raw);
        } catch (...) {
            return fallback;
        }
    }

    static int getInt(const std::string& json, const std::string& key, int fallback = 0) {
        std::string raw = findValueRaw(json, key);
        if (raw.empty()) return fallback;
        try {
            return std::stoi(raw);
        } catch (...) {
            return fallback;
        }
    }

    static std::string getString(const std::string& json, const std::string& key, const std::string& fallback = "") {
        std::string raw = findValueRaw(json, key);
        return raw.empty() ? fallback : raw;
    }

    static bool getBool(const std::string& json, const std::string& key, bool fallback = false) {
        std::string raw = findValueRaw(json, key);
        if (raw == "true") return true;
        if (raw == "false") return false;
        return fallback;
    }

    static std::string escape(const std::string& input) {
        std::string out;
        out.reserve(input.size());
        for (char c : input) {
            if (c == '"') out += "\\\"";
            else if (c == '\\') out += "\\\\";
            else if (c == '\n') out += "\\n";
            else out += c;
        }
        return out;
    }
};

#endif // JSON_HELPER_H
