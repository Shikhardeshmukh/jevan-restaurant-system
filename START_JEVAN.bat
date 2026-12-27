@echo off
title Jevan Restaurant System - One-Click Launcher
echo ==========================================================
echo   Jevan Restaurant Management System - Starting Live Demo
echo ==========================================================
echo.
cd /d "%~dp0"

if not exist "backend\node_modules" (
  echo Installing backend dependencies...
  pushd backend && call npm install && popd
)

echo Starting Backend (port 5000) + Test Console + Booking Widget...
start "Jevan Backend" cmd /k "cd /d "%~dp0backend" && npm run start:demo"

echo Waiting for server to start...
timeout /t 4 /nobreak >nul
start http://localhost:5000/test-console
start http://localhost:5000/booking

echo.
echo Live URLs:
echo   Test Console : http://localhost:5000/test-console
echo   Booking Page : http://localhost:5000/booking
echo   Health Check : http://localhost:5000/api/health
echo.
pause
