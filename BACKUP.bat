@echo off
title Jevan Restaurant Ecosystem - Database Backup
for /f "tokens=1-3 delims=/- " %%a in ('date /t') do set STAMP=%%c-%%a-%%b
if not exist backups mkdir backups
where mongodump >nul 2>nul
if %errorlevel% neq 0 (
  echo [WARN] mongodump not found on PATH. Install MongoDB Database Tools or use Owner Dashboard -> Export Backup JSON.
  exit /b 1
)
mongodump --db=jevan_restaurant --out=backups\jevan_%STAMP%
if %errorlevel% neq 0 (
  echo [ERROR] Backup failed!
  exit /b 1
)
echo [OK] Backup saved to backups\jevan_%STAMP%
pause
