# 🔍 Factify - Complete Deepfake Detection System

**Factify** is a comprehensive deepfake detection system that combines MesoNet deep learning with advanced explainability features including Grad-CAM heatmaps and intelligent textual reasoning.

## 🌟 Features

### 🧠 **Advanced AI Detection**
- **MesoNet Integration**: State-of-the-art CNN architecture for deepfake detection
- **High Accuracy**: Optimized for reliable fake/real classification
- **Dual Analysis**: Support for both images and videos

### 🔥 **Explainable AI (XAI)**
- **Grad-CAM Heatmaps**: Visual explanations showing AI attention regions
- **Textual Reasoning**: Human-readable explanations of detection decisions
- **Confidence Analysis**: Detailed confidence levels and uncertainty quantification

### 🎬 **Comprehensive Media Support**
- **Image Analysis**: Single image detection with heatmap overlays
- **Video Analysis**: Frame-by-frame analysis with temporal consistency checks
- **Multiple Formats**: JPG, PNG, GIF, WebP, MP4, AVI, MOV, WebM, and more

### 🎨 **Modern Interface**
- **React + TailwindCSS**: Beautiful, responsive user interface
- **Real-time Progress**: Visual progress tracking during analysis
- **Interactive Results**: Detailed result display with downloadable reports

## 🚀 Quick Start

### **Prerequisites**
- **Python 3.8+** with pip
- **Node.js 16+** with npm
- **8GB+ RAM** (recommended for video processing)
- **2GB+ free disk space**

### **1. Backend Setup**

```bash
# Navigate to backend directory
cd factify_complete/backend

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Create required directories
mkdir uploads models static/heatmaps

# Start Flask backend
python app.py
```

The backend will start on `http://localhost:5000`

### **2. Frontend Setup**

```bash
# Open new terminal and navigate to frontend directory
cd factify_complete/frontend

# Install Node.js dependencies
npm install

# Start React development server
npm start
```

The frontend will start on `http://localhost:3000`

### **3. Access the Application**

Open your browser and go to: **`http://localhost:3000`**

## 📊 How to Use

### **Image Analysis**
1. **Select "Image Analysis"** mode
2. **Upload an image** (JPG, PNG, GIF, WebP)
3. **Click "Analyze Image for Deepfakes"**
4. **View results** including:
   - REAL/FAKE classification
   - Confidence percentage
   - AI explanation
   - Grad-CAM heatmap showing suspicious regions

### **Video Analysis**
1. **Select "Video Analysis"** mode
2. **Upload a video** (MP4, AVI, MOV, WebM)
3. **Click "Analyze Video for Deepfakes"**
4. **View results** including:
   - Overall REAL/FAKE classification
   - Frame-by-frame analysis statistics
   - Multiple sample heatmaps from key frames
   - Fake frame ratio visualization

## 🔧 Configuration

### **Environment Variables**
Create a `.env` file in the backend directory:

```env
# Model Configuration
MESONET_MODEL_PATH=models/mesonet.h5
CONFIDENCE_THRESHOLD=0.5

# Video Processing
VIDEO_FRAME_STEP=10
MAX_FRAMES_TO_ANALYZE=50
SAMPLE_HEATMAPS_COUNT=3

# Server Configuration
FLASK_ENV=development
FLASK_DEBUG=True
```

### **Model Setup**
- **Option 1**: Place your trained MesoNet model at `backend/models/mesonet.h5`
- **Option 2**: The system will create a mock model for testing if no model is found

## 📡 API Reference

### **Image Analysis**
```bash
POST http://localhost:5000/predict/image
Content-Type: multipart/form-data

# Response:
{
  "success": true,
  "label": "FAKE",
  "confidence": 85.67,
  "reason": "Strong indicators of AI manipulation detected...",
  "heatmap_url": "http://localhost:5000/static/heatmaps/heatmap_123.png",
  "processing_time_ms": 1250
}
```

### **Video Analysis**
```bash
POST http://localhost:5000/predict/video
Content-Type: multipart/form-data

# Response:
{
  "success": true,
  "label": "FAKE",
  "confidence": 78.34,
  "fake_frame_ratio": 0.67,
  "reason": "Multiple frames show inconsistencies...",
  "sample_heatmaps": [
    "http://localhost:5000/static/heatmaps/video_frame_1.png",
    "http://localhost:5000/static/heatmaps/video_frame_2.png"
  ],
  "frames_analyzed": 30,
  "fake_frames_count": 20
}
```

### **System Status**
```bash
GET http://localhost:5000/status

# Response:
{
  "service": "Factify",
  "status": "running",
  "model_loaded": true,
  "features": {
    "gradcam_heatmaps": true,
    "video_analysis": true,
    "textual_reasoning": true
  }
}
```

## 🎯 Understanding Results

### **Confidence Levels**
- **90-100%**: Very High Confidence
- **70-89%**: High Confidence
- **50-69%**: Moderate Confidence
- **30-49%**: Low Confidence
- **0-29%**: Very Low Confidence

### **Grad-CAM Heatmaps**
- **🔴 Red Areas**: High AI attention - suspicious regions
- **🔵 Blue Areas**: Low AI attention - normal regions
- **🟡 Yellow/Orange**: Moderate attention levels

### **Video Analysis**
- **Fake Frame Ratio**: Percentage of frames classified as fake
- **Sample Heatmaps**: Representative frames showing AI attention
- **Overall Label**: FAKE if >50% of frames are detected as fake

## 📁 Project Structure

```
factify_complete/
├── backend/                    # 🐍 Flask Backend
│   ├── app.py                 # Main Flask application
│   ├── requirements.txt       # Python dependencies
│   ├── uploads/              # Temporary file storage
│   ├── models/               # AI model storage
│   └── static/heatmaps/      # Generated heatmap images
│
├── frontend/                  # ⚛️ React Frontend
│   ├── src/
│   │   ├── App.jsx           # Main React component
│   │   ├── App.css           # TailwindCSS styling
│   │   └── index.js          # Entry point
│   ├── public/
│   │   └── index.html        # HTML template
│   ├── package.json          # Node.js dependencies
│   └── tailwind.config.js    # TailwindCSS configuration
│
└── README.md                  # This file
```

## 🧪 Testing

### **Test with Sample Files**
1. **Images**: Upload JPG/PNG images to test image detection
2. **Videos**: Upload MP4/AVI videos to test video analysis
3. **Check Results**: Verify heatmaps are generated and displayed correctly

### **API Testing**
```bash
# Test server status
curl http://localhost:5000/status

# Test image upload (replace with actual file)
curl -X POST -F "file=@test_image.jpg" http://localhost:5000/predict/image

# Test video upload (replace with actual file)
curl -X POST -F "file=@test_video.mp4" http://localhost:5000/predict/video
```

## 🛠️ Troubleshooting

### **Backend Issues**

#### **"Model not loaded" Error**
- Ensure TensorFlow is installed: `pip install tensorflow`
- Check model path in configuration
- System will use mock model if no real model is found

#### **"Module not found" Errors**
```bash
pip install -r requirements.txt
```

#### **Port 5000 Already in Use**
```bash
# Kill process using port 5000
# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux:
lsof -ti:5000 | xargs kill -9
```

### **Frontend Issues**

#### **"npm install" Fails**
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

#### **CORS Errors**
- Ensure Flask backend is running with CORS enabled
- Check that backend URL in frontend matches (localhost:5000)

#### **TailwindCSS Not Working**
```bash
# Rebuild TailwindCSS
npm run build
```

### **Performance Issues**

#### **Slow Video Processing**
- Reduce `MAX_FRAMES_TO_ANALYZE` in backend configuration
- Use shorter test videos initially
- Ensure sufficient RAM (8GB+ recommended)

#### **Heatmap Generation Fails**
- Check that `matplotlib` and `opencv-python` are installed
- Ensure `static/heatmaps/` directory exists and is writable

## 🚀 Production Deployment

### **Backend (Flask)**
```bash
# Install production server
pip install gunicorn

# Run with Gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

### **Frontend (React)**
```bash
# Build for production
npm run build

# Serve with nginx or deploy to:
# - Netlify
# - Vercel
# - AWS S3 + CloudFront
```

## 🎉 Features Included

### ✅ **Core Requirements**
- [x] Flask backend with MesoNet integration
- [x] React frontend with TailwindCSS
- [x] Image and video deepfake detection
- [x] Grad-CAM heatmap generation
- [x] Textual reasoning explanations
- [x] Full frontend-backend integration
- [x] CORS support
- [x] Error handling

### ✅ **Enhanced Features**
- [x] Downloadable JSON reports
- [x] Video progress visualization
- [x] Confidence-based color coding
- [x] Responsive design
- [x] Real-time progress tracking
- [x] Server status monitoring
- [x] File preview functionality

## 📞 Support

If you encounter any issues:

1. **Check the troubleshooting section** above
2. **Verify all dependencies** are installed correctly
3. **Ensure both backend and frontend** are running
4. **Check browser console** for any JavaScript errors
5. **Check Flask logs** for backend errors

## 🎯 Next Steps

1. **Start both servers** (backend on :5000, frontend on :3000)
2. **Open http://localhost:3000** in your browser
3. **Upload a test image or video**
4. **Analyze and view the results** with heatmaps!

**🎉 Enjoy using Factify for advanced deepfake detection with explainable AI!**
