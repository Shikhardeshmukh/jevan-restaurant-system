@echo off
title Jevan 80mm Thermal Print Relay
echo ==========================================================
echo   Jevan 80mm Thermal Printer Relay (LAN TCP Port 9100)
echo ==========================================================
echo.
if "%API_URL%"=="" set /p API_URL=Enter Backend HTTPS URL (e.g. https://jevan-backend.onrender.com): 
if "%PRINT_RELAY_KEY%"=="" set /p PRINT_RELAY_KEY=Enter PRINT_RELAY_KEY from backend .env: 
cd /d "%~dp0backend"
node print-relay/relay.js
pause
