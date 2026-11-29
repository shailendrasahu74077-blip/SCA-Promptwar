@echo off
TITLE Recruitment Offer Verification & Fraud Prevention Platform
echo ================================================================
echo   Starting Recruitment Offer Verification & Fraud Prevention Platform
echo ================================================================
echo.

:: Check for Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Node.js is not found in your PATH.
  echo Please install Node.js from https://nodejs.org
  pause
  exit /b 1
)

:: Check if backend node_modules exist, if not install them
if not exist "%~dp0backend\node_modules" (
  echo [Setup] Installing backend dependencies...
  cd /d "%~dp0backend"
  call npm install
  cd /d "%~dp0"
)

:: Start the platform via start.js
echo [Starting] Launching web server and opening default browser...
node "%~dp0start.js"

pause
