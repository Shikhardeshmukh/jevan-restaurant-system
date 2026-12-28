@echo off
title Jevan Restaurant Ecosystem - Installer
echo =========================================================
echo   Jevan Restaurant Management Ecosystem - INSTALLER
echo =========================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js 20/22 LTS is not installed.
  echo Please install Node.js LTS from https://nodejs.org and re-run INSTALL.bat.
  pause
  exit /b 1
)
for /f "tokens=*" %%v in ('node -v') do echo [OK] Node.js detected: %%v

echo.
echo [1/6] Installing Backend dependencies...
call npm --prefix backend ci
if %errorlevel% neq 0 exit /b 1

echo [2/6] Installing & building QR Menu...
call npm --prefix apps\qr-menu\jevan-qr-menu ci && call npm --prefix apps\qr-menu\jevan-qr-menu run build
if %errorlevel% neq 0 exit /b 1

echo [3/6] Installing & building Captain App...
call npm --prefix apps\captain-app\jevan-captain-app ci && call npm --prefix apps\captain-app\jevan-captain-app run build
if %errorlevel% neq 0 exit /b 1

echo [4/6] Installing & building POS Billing UI...
call npm --prefix "apps\pos-billing\pos billing ui" ci && call npm --prefix "apps\pos-billing\pos billing ui" run build
if %errorlevel% neq 0 exit /b 1

echo [5/6] Installing & building Owner Dashboard...
call npm --prefix "apps\owner-dashboard\owner dashboard final" ci && call npm --prefix "apps\owner-dashboard\owner dashboard final" run build
if %errorlevel% neq 0 exit /b 1

echo [6/6] Installing & building Kitchen Display System (KDS)...
call npm --prefix apps\kitchen-display ci && call npm --prefix apps\kitchen-display run build
if %errorlevel% neq 0 exit /b 1

echo.
echo Launching secure First-Run Setup Wizard...
echo (MongoDB must be running locally or provide your Atlas URI.)
node backend\scripts\setup-wizard.js
echo.
echo Installation complete! Run START.bat to launch all services.
pause
