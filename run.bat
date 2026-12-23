@echo off
set PATH=C:\msys64\ucrt64\bin;%PATH%
if not exist backend\build\beyond-bmi-server.exe (
  call backend\build.bat
)
echo Starting Beyond BMI C++ OOP Server on http://localhost:8080 ...
backend\build\beyond-bmi-server.exe
