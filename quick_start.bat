@echo off
REM Quick Start Script for MesoNet Deepfake Detection
REM This script helps set up and run both Flask backend and React frontend

echo.
echo ========================================
echo  MesoNet Deepfake Detection Setup
echo ========================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js 16+ from https://nodejs.org
    pause
    exit /b 1
)

echo ✅ Python and Node.js are available
echo.

REM Setup Flask Backend
echo 🐍 Setting up Flask Backend...
cd flask_backend

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    echo Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate

REM Install Python dependencies
echo Installing Python dependencies...
pip install -r requirements.txt

echo ✅ Flask backend setup complete
echo.

REM Setup React Frontend
echo ⚛️ Setting up React Frontend...
cd ..\simple_frontend

REM Install Node.js dependencies
echo Installing Node.js dependencies...
call npm install

echo ✅ React frontend setup complete
echo.

REM Instructions
echo ========================================
echo  Setup Complete! 🎉
echo ========================================
echo.
echo To start the application:
echo.
echo 1. Start Flask Backend (Terminal 1):
echo    cd flask_backend
echo    venv\Scripts\activate
echo    python app.py
echo.
echo 2. Start React Frontend (Terminal 2):
echo    cd simple_frontend
echo    npm start
echo.
echo 3. Open browser to: http://localhost:3000
echo.
echo ========================================
echo.

REM Ask if user wants to start servers now
set /p choice="Start servers now? (y/n): "
if /i "%choice%"=="y" (
    echo.
    echo Starting Flask backend...
    cd ..\flask_backend
    call venv\Scripts\activate
    start "Flask Backend" cmd /k "python app.py"
    
    echo Starting React frontend...
    cd ..\simple_frontend
    timeout /t 3 /nobreak >nul
    start "React Frontend" cmd /k "npm start"
    
    echo.
    echo ✅ Both servers are starting...
    echo Flask Backend: http://localhost:5000
    echo React Frontend: http://localhost:3000
    echo.
) else (
    echo.
    echo Use the instructions above to start the servers manually.
)

pause
