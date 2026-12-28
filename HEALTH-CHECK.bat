@echo off
title Jevan Restaurant Ecosystem - Health Check
echo Checking Jevan Restaurant API health...
curl -s http://127.0.0.1:5000/api/health
echo.
echo.
echo Checking Windows Node.js version...
node -v
echo.
pause
