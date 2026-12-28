@echo off
title Jevan Restaurant Ecosystem - Safe Update
echo =========================================================
echo   SAFE UPDATE (Backs up database first before pulling!)
echo =========================================================
call BACKUP.bat
if %errorlevel% neq 0 (
  echo [ABORTED] Backup failed. Update cancelled to protect your data.
  pause
  exit /b 1
)
call git pull --ff-only
call npm --prefix backend ci
call npm --prefix apps\qr-menu\jevan-qr-menu ci && call npm --prefix apps\qr-menu\jevan-qr-menu run build
call npm --prefix apps\captain-app\jevan-captain-app ci && call npm --prefix apps\captain-app\jevan-captain-app run build
call npm --prefix "apps\pos-billing\pos billing ui" ci && call npm --prefix "apps\pos-billing\pos billing ui" run build
call npm --prefix "apps\owner-dashboard\owner dashboard final" ci && call npm --prefix "apps\owner-dashboard\owner dashboard final" run build
call npm --prefix apps\kitchen-display ci && call npm --prefix apps\kitchen-display run build
echo Update complete! Restart services using STOP.bat then START.bat.
pause
