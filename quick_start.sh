#!/bin/bash

# Quick Start Script for MesoNet Deepfake Detection
# This script helps set up and run both Flask backend and React frontend

echo ""
echo "========================================"
echo " MesoNet Deepfake Detection Setup"
echo "========================================"
echo ""

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed or not in PATH"
    echo "Please install Python 3.8+ from your package manager"
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed or not in PATH"
    echo "Please install Node.js 16+ from https://nodejs.org"
    exit 1
fi

echo "✅ Python and Node.js are available"
echo ""

# Setup Flask Backend
echo "🐍 Setting up Flask Backend..."
cd flask_backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install Python dependencies
echo "Installing Python dependencies..."
pip install -r requirements.txt

echo "✅ Flask backend setup complete"
echo ""

# Setup React Frontend
echo "⚛️ Setting up React Frontend..."
cd ../simple_frontend

# Install Node.js dependencies
echo "Installing Node.js dependencies..."
npm install

echo "✅ React frontend setup complete"
echo ""

# Instructions
echo "========================================"
echo " Setup Complete! 🎉"
echo "========================================"
echo ""
echo "To start the application:"
echo ""
echo "1. Start Flask Backend (Terminal 1):"
echo "   cd flask_backend"
echo "   source venv/bin/activate"
echo "   python app.py"
echo ""
echo "2. Start React Frontend (Terminal 2):"
echo "   cd simple_frontend"
echo "   npm start"
echo ""
echo "3. Open browser to: http://localhost:3000"
echo ""
echo "========================================"
echo ""

# Ask if user wants to start servers now
read -p "Start servers now? (y/n): " choice
case "$choice" in 
  y|Y ) 
    echo ""
    echo "Starting Flask backend..."
    cd ../flask_backend
    source venv/bin/activate
    
    # Start Flask in background
    python app.py &
    FLASK_PID=$!
    
    echo "Flask backend started (PID: $FLASK_PID)"
    sleep 3
    
    echo "Starting React frontend..."
    cd ../simple_frontend
    
    # Start React in background
    npm start &
    REACT_PID=$!
    
    echo "React frontend started (PID: $REACT_PID)"
    echo ""
    echo "✅ Both servers are running:"
    echo "Flask Backend: http://localhost:5000"
    echo "React Frontend: http://localhost:3000"
    echo ""
    echo "Press Ctrl+C to stop both servers"
    
    # Wait for user interrupt
    trap "echo ''; echo 'Stopping servers...'; kill $FLASK_PID $REACT_PID 2>/dev/null; exit" INT
    wait
    ;;
  * ) 
    echo ""
    echo "Use the instructions above to start the servers manually."
    ;;
esac
