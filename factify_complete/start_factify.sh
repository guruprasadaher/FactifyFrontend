#!/bin/bash
# Factify - Complete Deepfake Detection System
# Quick Start Script for macOS/Linux

echo ""
echo "========================================"
echo " 🔍 Factify - Deepfake Detection System"
echo " Complete Setup & Launch"
echo "========================================"
echo ""

# Check Python installation
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed or not in PATH"
    echo "Please install Python 3.8+ from https://python.org"
    exit 1
fi

# Check Node.js installation
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed or not in PATH"
    echo "Please install Node.js 16+ from https://nodejs.org"
    exit 1
fi

echo "✅ Python and Node.js are available"
echo ""

# Setup Backend
echo "🐍 Setting up Factify Backend..."
cd backend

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

# Create required directories
mkdir -p uploads models static/heatmaps

echo "✅ Backend setup complete"
echo ""

# Setup Frontend
echo "⚛️ Setting up Factify Frontend..."
cd ../frontend

# Install Node.js dependencies
echo "Installing Node.js dependencies..."
npm install

echo "✅ Frontend setup complete"
echo ""

echo "========================================"
echo " 🎉 Setup Complete!"
echo "========================================"
echo ""
echo "Factify Features:"
echo "• 🧠 MesoNet deepfake detection"
echo "• 🔥 Grad-CAM explainability heatmaps"
echo "• 🎬 Image and video analysis"
echo "• 📊 Advanced textual reasoning"
echo "• 🎨 Modern React interface"
echo ""
echo "To start Factify:"
echo ""
echo "1. Backend (Terminal 1):"
echo "   cd backend"
echo "   source venv/bin/activate"
echo "   python app.py"
echo ""
echo "2. Frontend (Terminal 2):"
echo "   cd frontend"
echo "   npm start"
echo ""
echo "3. Open browser: http://localhost:3000"
echo ""
echo "========================================"
echo ""

# Ask if user wants to start servers now
read -p "Start Factify servers now? (y/n): " choice
if [[ $choice == [Yy]* ]]; then
    echo ""
    echo "🚀 Starting Factify Backend..."
    cd backend
    source venv/bin/activate
    
    # Start backend in background
    python app.py &
    BACKEND_PID=$!
    
    echo "🚀 Starting Factify Frontend..."
    cd ../frontend
    sleep 3
    
    # Start frontend
    npm start &
    FRONTEND_PID=$!
    
    echo ""
    echo "✅ Factify is starting up..."
    echo "🔗 Backend API: http://localhost:5000"
    echo "🌐 Frontend UI: http://localhost:3000"
    echo ""
    echo "Wait for both servers to fully load, then open:"
    echo "http://localhost:3000"
    echo ""
    echo "Press Ctrl+C to stop both servers"
    
    # Wait for user interrupt
    trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
    wait
else
    echo ""
    echo "Use the instructions above to start Factify manually."
    echo ""
    echo "💡 Tip: The system includes a mock MesoNet model for testing"
    echo "   if you don't have a trained model file yet."
fi
