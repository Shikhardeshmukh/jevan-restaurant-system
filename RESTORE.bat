@echo off
title Jevan Restaurant Ecosystem - Database Restore
echo WARNING: Restoring overwrites existing records in jevan_restaurant.
set /p BDIR="Enter backup folder path (e.g. backups\jevan_2026-12-28\jevan_restaurant): "
if not exist "%BDIR%" (
  echo [ERROR] Folder not found: %BDIR%
  pause
  exit /b 1
)
where mongorestore >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] mongorestore not found on PATH. Install MongoDB Database Tools.
  pause
  exit /b 1
)
set /p CONFIRM="Type RESTORE to confirm restoring %BDIR%: "
if not "%CONFIRM%"=="RESTORE" (
  echo Cancelled.
  pause
  exit /b 0
)
mongorestore --db=jevan_restaurant --drop "%BDIR%"
echo Restore finished!
pause
