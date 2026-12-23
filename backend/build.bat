@echo off
echo Compiling Beyond BMI C++ OOP Backend...
set PATH=C:\msys64\ucrt64\bin;%PATH%
if not exist backend\build mkdir backend\build
g++ -std=c++17 -Wall -Wextra -O2 -Ibackend\include ^
  backend\src\UserProfile.cpp ^
  backend\src\BMICalculator.cpp ^
  backend\src\BodyMetricsCalculator.cpp ^
  backend\src\EnergyCalculator.cpp ^
  backend\src\HealthReport.cpp ^
  backend\src\main.cpp ^
  -o backend\build\beyond-bmi-server.exe -lws2_32

if %ERRORLEVEL% NEQ 0 (
  echo Build failed!
  exit /b 1
)
echo Build succeeded: backend\build\beyond-bmi-server.exe
