@echo off
REM SatyaNetra - Advanced Deepfake Detection System
REM Quick Start Script for Windows

echo.
echo ========================================
echo  🔍 SatyaNetra Setup & Launch
echo  Advanced Deepfake Detection System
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
echo 🐍 Setting up SatyaNetra Backend...
cd satyanetra_backend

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
if not exist "static\heatmaps" mkdir static\heatmaps
if not exist "uploads" mkdir uploads
if not exist "models" mkdir models

echo ✅ Backend setup complete
echo.

REM Setup Frontend
echo ⚛️ Setting up SatyaNetra Frontend...
cd ..\satyanetra_frontend

REM Install Node.js dependencies
echo Installing Node.js dependencies...
call npm install

echo ✅ Frontend setup complete
echo.

REM Check for MesoNet model
cd ..\satyanetra_backend
if not exist "models\mesonet.h5" (
    echo ⚠️  MesoNet model not found at models\mesonet.h5
    echo    The system will use a mock model for testing.
    echo    For production, place your trained MesoNet model at:
    echo    models\mesonet.h5
    echo.
)

REM Instructions
echo ========================================
echo  🎉 Setup Complete!
echo ========================================
echo.
echo SatyaNetra Features:
echo • 🧠 MesoNet deepfake detection
echo • 🔥 Grad-CAM explainability heatmaps  
echo • 🎬 Video frame-by-frame analysis
echo • 📊 Advanced textual reasoning
echo • 🎨 Modern React interface
echo.
echo To start SatyaNetra:
echo.
echo 1. Backend (Terminal 1):
echo    cd satyanetra_backend
echo    venv\Scripts\activate
echo    python app.py
echo.
echo 2. Frontend (Terminal 2):
echo    cd satyanetra_frontend
echo    npm start
echo.
echo 3. Open browser: http://localhost:3000
echo.
echo ========================================
echo.

REM Ask if user wants to start servers now
set /p choice="Start SatyaNetra servers now? (y/n): "
if /i "%choice%"=="y" (
    echo.
    echo 🚀 Starting SatyaNetra Backend...
    cd satyanetra_backend
    call venv\Scripts\activate
    start "SatyaNetra Backend" cmd /k "python app.py"
    
    echo 🚀 Starting SatyaNetra Frontend...
    cd ..\satyanetra_frontend
    timeout /t 3 /nobreak >nul
    start "SatyaNetra Frontend" cmd /k "npm start"
    
    echo.
    echo ✅ SatyaNetra is starting up...
    echo 🔗 Backend API: http://localhost:5000
    echo 🌐 Frontend UI: http://localhost:3000
    echo.
    echo Wait for both servers to fully load, then open:
    echo http://localhost:3000
    echo.
) else (
    echo.
    echo Use the instructions above to start SatyaNetra manually.
    echo.
    echo 💡 Tip: Run 'python test_satyanetra.py' in the backend directory
    echo    to test the system after starting the servers.
)

pause
