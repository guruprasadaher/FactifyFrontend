# 🔍 MesoNet Deepfake Detection Setup Guide

This guide provides step-by-step instructions to set up both the **Flask backend** and **React frontend** for MesoNet deepfake detection.

## 📋 Table of Contents

1. [System Requirements](#system-requirements)
2. [MesoNet Model Setup](#mesonet-model-setup)
3. [Flask Backend Setup](#flask-backend-setup)
4. [React Frontend Setup](#react-frontend-setup)
5. [Running the Application](#running-the-application)
6. [Testing the System](#testing-the-system)
7. [Troubleshooting](#troubleshooting)
8. [Existing Advanced System](#existing-advanced-system)

## 🖥️ System Requirements

### Minimum Requirements
- **Python**: 3.8 or higher
- **Node.js**: 16.0 or higher
- **RAM**: 4GB minimum, 8GB+ recommended
- **Storage**: 2GB free space
- **OS**: Windows 10+, macOS 10.15+, or Linux

### Recommended for GPU Acceleration
- **NVIDIA GPU** with CUDA support
- **CUDA**: 11.8 or higher
- **cuDNN**: 8.6 or higher
- **VRAM**: 4GB+ for video processing

## 🤖 MesoNet Model Setup

### Option 1: Download Pre-trained Model

1. **Download MesoNet Repository:**
   ```bash
   git clone https://github.com/DariusAf/MesoNet.git
   cd MesoNet
   ```

2. **Download Pre-trained Weights:**
   - Visit the [MesoNet releases](https://github.com/DariusAf/MesoNet/releases)
   - Download `Meso4_DF.h5` (for deepfake detection)
   - Place in `MesoNet/weights/` directory

### Option 2: Use Your Own Model

1. **Place your model file:**
   ```
   models/
   └── mesonet.h5  # Your trained model
   ```

2. **Update configuration:**
   - Set `MESONET_MODEL_PATH` environment variable
   - Or modify the path in `flask_backend/app.py`

## 🐍 Flask Backend Setup

### 1. Navigate to Flask Backend Directory
```bash
cd flask_backend
```

### 2. Create Virtual Environment (Recommended)
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables (Optional)
Create a `.env` file in the `flask_backend` directory:
```env
# Model Configuration
MESONET_MODEL_PATH=models/mesonet.h5
MESONET_REPO_PATH=MesoNet
CONFIDENCE_THRESHOLD=0.5
VIDEO_FRAME_COUNT=16

# Server Configuration
FLASK_ENV=development
FLASK_DEBUG=True
```

### 5. Test Flask Backend
```bash
python app.py
```

You should see:
```
🚀 Starting MesoNet Deepfake Detection Server...
==================================================
✅ Model loaded successfully
📁 Upload folder: uploads
🎯 Confidence threshold: 0.5
📹 Video frame sampling: 16 frames
==================================================
 * Running on all addresses (0.0.0.0)
 * Running on http://127.0.0.1:5000
 * Running on http://[your-ip]:5000
```

## ⚛️ React Frontend Setup

### Option 1: Simple Frontend (Recommended for Testing)

1. **Navigate to Simple Frontend Directory:**
   ```bash
   cd simple_frontend
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Start Development Server:**
   ```bash
   npm start
   ```

4. **Open Browser:**
   - Navigate to `http://localhost:3000`
   - The app should automatically connect to Flask backend on `http://localhost:5000`

### Option 2: Advanced Frontend (Your Existing System)

Your existing system already has a sophisticated React frontend with:
- Multiple detection pages (`DeepfakeDetect.tsx`, `DetectionPage.tsx`)
- Advanced UI components
- User authentication
- Activity logging
- Multiple detection providers

To use the existing frontend:
```bash
cd frontend
npm install
npm run dev
```

## 🚀 Running the Application

### Step-by-Step Startup

1. **Start Flask Backend** (Terminal 1):
   ```bash
   cd flask_backend
   python app.py
   ```
   Wait for "Model loaded successfully" message.

2. **Start React Frontend** (Terminal 2):
   ```bash
   # Simple frontend
   cd simple_frontend
   npm start

   # OR existing advanced frontend
   cd frontend
   npm run dev
   ```

3. **Access the Application:**
   - Simple Frontend: `http://localhost:3000`
   - Advanced Frontend: `http://localhost:8080` (or configured port)

## 🧪 Testing the System

### 1. Test Server Status
- Open the React app
- Check the "Server Status" section
- Should show "✅ Server: running" and "🤖 Model: Loaded"

### 2. Test Image Detection
1. Download a test image (any JPG/PNG)
2. Upload via the web interface
3. Click "Analyze for Deepfakes"
4. Should return results within 5-30 seconds

### 3. Test Video Detection
1. Upload a short video file (MP4/AVI)
2. Analyze using the interface
3. Processing time depends on video length and frame count

### 4. Test API Directly
```bash
# Test status endpoint
curl http://localhost:5000/status

# Test prediction endpoint
curl -X POST -F "file=@test_image.jpg" http://localhost:5000/predict
```

## 🔧 Troubleshooting

### Common Issues

#### 1. "Model not loaded" Error
**Symptoms:** Server starts but model shows as "Not loaded"

**Solutions:**
- Check if `mesonet.h5` file exists and is accessible
- Verify TensorFlow installation: `python -c "import tensorflow; print(tensorflow.__version__)"`
- Try using mock model first (automatically used if real model fails)
- Check file permissions on model file

#### 2. "Server not reachable" Error
**Symptoms:** Frontend can't connect to backend

**Solutions:**
- Ensure Flask backend is running on port 5000
- Check firewall settings
- Try accessing `http://localhost:5000/status` directly in browser
- Verify CORS is enabled (should be automatic)

#### 3. File Upload Fails
**Symptoms:** "File too large" or upload errors

**Solutions:**
- Check file size (max 100MB by default)
- Verify file format is supported
- Ensure `uploads/` directory exists and is writable
- Check available disk space

#### 4. Slow Processing
**Symptoms:** Analysis takes very long

**Solutions:**
- Reduce video frame count (set `VIDEO_FRAME_COUNT=8`)
- Use smaller input files for testing
- Enable GPU acceleration if available
- Close other resource-intensive applications

#### 5. Import Errors
**Symptoms:** Python import failures

**Solutions:**
```bash
# Reinstall dependencies
pip uninstall tensorflow opencv-python
pip install tensorflow opencv-python

# For GPU support
pip install tensorflow[and-cuda]

# Alternative CPU-only installation
pip install tensorflow-cpu
```

### Environment-Specific Issues

#### Windows
- Use `python` instead of `python3`
- Ensure Visual C++ redistributables are installed
- Try running as administrator if permission issues occur

#### macOS
- Install Xcode command line tools: `xcode-select --install`
- Use `python3` and `pip3` explicitly
- For M1/M2 Macs, use `tensorflow-macos`

#### Linux
- Install system dependencies:
  ```bash
  sudo apt-get update
  sudo apt-get install python3-opencv python3-dev
  ```
- Ensure proper permissions on directories

## 🏗️ Existing Advanced System

Your project already includes a sophisticated deepfake detection system with:

### Backend Features (Node.js/TypeScript)
- **Express server** with comprehensive API routes
- **MesoNet integration** via Python subprocess
- **Multiple detection providers** (Microsoft, Sensity, etc.)
- **File upload handling** with validation
- **Database integration** (MongoDB)
- **Activity logging** and user management
- **Cloud storage** support (AWS S3, Cloudinary)

### Frontend Features (React/TypeScript)
- **Modern UI** with Tailwind CSS and Radix components
- **Multiple detection pages** with different interfaces
- **User authentication** and profile management
- **Activity dashboard** with analytics
- **Blog system** for sharing results
- **Responsive design** for mobile/desktop

### To Use Your Advanced System:

1. **Backend:**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. **Configure Environment:**
   - Copy `.env.example` to `.env`
   - Set up MongoDB connection
   - Configure MesoNet paths
   - Set up cloud storage (optional)

## 📊 API Reference

### Flask Backend Endpoints

#### GET /status
Returns server and model status.

**Response:**
```json
{
  "server_status": "running",
  "model_loaded": true,
  "confidence_threshold": 0.5,
  "supported_formats": {
    "images": ["png", "jpg", "jpeg", "gif", "bmp", "webp"],
    "videos": ["mp4", "avi", "mov", "mkv", "webm", "flv"]
  }
}
```

#### POST /predict
Analyzes uploaded file for deepfake content.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: File with key "file"

**Response:**
```json
{
  "label": "FAKE" | "REAL",
  "confidence": 0.85,
  "is_deepfake": true,
  "analysis": "High confidence deepfake detection...",
  "processing_time_ms": 1250,
  "frames_processed": 16,
  "file_info": {
    "original_name": "test_video.mp4",
    "file_type": "video",
    "file_size_mb": 5.2
  }
}
```

## 🎯 Next Steps

1. **Production Deployment:**
   - Use Gunicorn or uWSGI for Flask backend
   - Build React app for production: `npm run build`
   - Set up reverse proxy (Nginx)
   - Configure SSL certificates

2. **Performance Optimization:**
   - Implement model caching
   - Add request queuing for high load
   - Use GPU acceleration
   - Optimize video frame sampling

3. **Enhanced Features:**
   - Add batch processing
   - Implement real-time detection
   - Add more detection models
   - Create API rate limiting

4. **Monitoring:**
   - Add logging and metrics
   - Set up health checks
   - Monitor resource usage
   - Track detection accuracy

## 📞 Support

If you encounter issues:

1. Check the troubleshooting section above
2. Verify all dependencies are installed correctly
3. Test with simple files first
4. Check server logs for detailed error messages
5. Ensure adequate system resources are available

---

**🎉 Congratulations!** You now have a complete MesoNet deepfake detection system with both simple and advanced interfaces. The Flask backend provides a clean API for deepfake detection, while the React frontend offers an intuitive user experience.
