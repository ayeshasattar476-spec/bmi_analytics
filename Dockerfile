FROM gcc:13 AS builder

WORKDIR /app
COPY backend/ ./backend/

RUN g++ -std=c++17 -O2 -Ibackend/include \
    backend/src/UserProfile.cpp \
    backend/src/BMICalculator.cpp \
    backend/src/BodyMetricsCalculator.cpp \
    backend/src/EnergyCalculator.cpp \
    backend/src/HealthReport.cpp \
    backend/src/main.cpp \
    -o beyond-bmi-server

FROM debian:bookworm-slim
WORKDIR /app
COPY --from=builder /app/beyond-bmi-server /app/beyond-bmi-server
COPY index.html styles.css app.js ./

EXPOSE 8080
CMD ["./beyond-bmi-server"]
