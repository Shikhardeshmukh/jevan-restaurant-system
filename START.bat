@echo off
title Jevan Restaurant Ecosystem - Launcher
echo Starting Jevan Restaurant Management Ecosystem...
echo.

if not exist backend\.env (
  echo [ERROR] backend\.env not found. Please run INSTALL.bat first.
  pause
  exit /b 1
)

start "Jevan Backend API (5000)" cmd /k "cd /d %~dp0backend && npm start"
timeout /t 3 /nobreak >nul
start "Jevan Print Relay" cmd /k "cd /d %~dp0backend && npm run relay"
start "Jevan POS Billing (3000)" cmd /k "cd /d %~dp0apps\pos-billing\pos billing ui && npm run preview -- --port 3000 --host"
start "Jevan KDS Display (5177)" cmd /k "cd /d %~dp0apps\kitchen-display && npm run preview -- --port 5177 --host"
start "Jevan Owner Dashboard (5175)" cmd /k "cd /d %~dp0apps\owner-dashboard\owner dashboard final && npm run preview -- --port 5175 --host"
start "Jevan Captain Web (5174)" cmd /k "cd /d %~dp0apps\captain-app\jevan-captain-app && npm run preview -- --port 5174 --host"

echo.
echo All services launched:
echo   Backend API:      http://localhost:5000/api/health
echo   Booking Widget:   http://localhost:5000/booking
echo   POS Billing:      http://localhost:3000
echo   Kitchen Display:  http://localhost:5177
echo   Owner Dashboard:  http://localhost:5175
echo   Captain App:      http://localhost:5174
echo.
pause
