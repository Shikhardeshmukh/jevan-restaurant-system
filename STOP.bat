@echo off
title Jevan Restaurant Ecosystem - Stop Services
echo Stopping Jevan Restaurant background windows...
taskkill /FI "WINDOWTITLE eq Jevan Backend API*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Jevan Print Relay*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Jevan POS Billing*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Jevan KDS Display*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Jevan Owner Dashboard*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq Jevan Captain Web*" /T /F >nul 2>nul
echo All Jevan services stopped. (Your MongoDB database service remains untouched.)
pause
