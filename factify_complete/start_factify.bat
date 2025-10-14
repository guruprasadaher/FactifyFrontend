@echo off
REM Factify - Complete Deepfake Detection System
REM Quick Start Script for Windows

echo.
echo ========================================
echo  🔍 Factify - Deepfake Detection System
echo  Complete Setup & Launch
echo ========================================
echo.

REM Check Python installation
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://python.org
    pause
    exit /b 1
)

REM Check Node.js installation
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed or not in PATH
    echo Please install Node.js 16+ from https://nodejs.org
    pause
    exit /b 1
)

echo ✅ Python and Node.js are available
echo.

REM Setup Backend
echo 🐍 Setting up Factify Backend...
cd backend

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

REM Create required directories
if not exist "uploads" mkdir uploads
if not exist "models" mkdir models
if not exist "static\heatmaps" mkdir static\heatmaps

echo ✅ Backend setup complete
echo.

REM Setup Frontend
echo ⚛️ Setting up Factify Frontend...
cd ..\frontend

REM Install Node.js dependencies
echo Installing Node.js dependencies...
call npm install

echo ✅ Frontend setup complete
echo.

echo ========================================
echo  🎉 Setup Complete!
echo ========================================
echo.
echo Factify Features:
echo • 🧠 MesoNet deepfake detection
echo • 🔥 Grad-CAM explainability heatmaps
echo • 🎬 Image and video analysis
echo • 📊 Advanced textual reasoning
echo • 🎨 Modern React interface
echo.
echo To start Factify:
echo.
echo 1. Backend (Terminal 1):
echo    cd backend
echo    venv\Scripts\activate
echo    python app.py
echo.
echo 2. Frontend (Terminal 2):
echo    cd frontend
echo    npm start
echo.
echo 3. Open browser: http://localhost:3000
echo.
echo ========================================
echo.

REM Ask if user wants to start servers now
set /p choice="Start Factify servers now? (y/n): "
if /i "%choice%"=="y" (
    echo.
    echo 🚀 Starting Factify Backend...
    cd backend
    call venv\Scripts\activate
    start "Factify Backend" cmd /k "python app.py"
    
    echo 🚀 Starting Factify Frontend...
    cd ..\frontend
    timeout /t 3 /nobreak >nul
    start "Factify Frontend" cmd /k "npm start"
    
    echo.
    echo ✅ Factify is starting up...
    echo 🔗 Backend API: http://localhost:5000
    echo 🌐 Frontend UI: http://localhost:3000
    echo.
    echo Wait for both servers to fully load, then open:
    echo http://localhost:3000
    echo.
) else (
    echo.
    echo Use the instructions above to start Factify manually.
    echo.
    echo 💡 Tip: The system includes a mock MesoNet model for testing
    echo    if you don't have a trained model file yet.
)

pause
