@echo off
title Jevan Restaurant - Connect MongoDB Atlas
cd /d "%~dp0backend"
if not exist "node_modules\mongoose\package.json" goto do_install
if not exist "node_modules\express\package.json" goto do_install
if not exist "node_modules\dotenv\package.json" goto do_install
goto run_script

:do_install
echo Installing backend dependencies. Please wait 1-2 minutes...
call npm install
if errorlevel 1 goto install_failed
echo.

:run_script
node scripts\connect-atlas.js
if errorlevel 1 goto script_failed
echo.
echo Starting Jevan Backend connected to your live MongoDB Atlas...
call npm start
goto end

:install_failed
echo ERROR: npm install failed. Check your internet connection and try again.
goto end

:script_failed
echo Setup did not complete. Check the error message above.

:end
pause
