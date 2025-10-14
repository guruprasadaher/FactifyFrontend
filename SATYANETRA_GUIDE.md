# 🔍 SatyaNetra - Advanced Deepfake Detection System

**SatyaNetra** is a comprehensive deepfake detection system that combines the power of MesoNet deep learning with advanced explainability features including Grad-CAM heatmaps and intelligent textual reasoning.

## 🌟 Key Features

### 🧠 Advanced AI Detection
- **MesoNet Integration**: State-of-the-art CNN architecture for deepfake detection
- **High Accuracy**: Trained on extensive deepfake datasets
- **Real-time Processing**: Fast inference for both images and videos

### 🔥 Explainable AI (XAI)
- **Grad-CAM Heatmaps**: Visual explanations showing AI attention regions
- **Textual Reasoning**: Human-readable explanations of detection decisions
- **Confidence Scoring**: Detailed confidence levels and uncertainty quantification

### 🎬 Comprehensive Media Support
- **Image Analysis**: Single image deepfake detection with heatmaps
- **Video Analysis**: Frame-by-frame analysis with temporal consistency checks
- **Multiple Formats**: Support for JPG, PNG, GIF, MP4, AVI, MOV, WebM, and more

### 📊 Advanced Analytics
- **Frame Statistics**: Detailed breakdown of fake vs. authentic frames
- **Temporal Analysis**: Detection of inconsistencies across video frames
- **Performance Metrics**: Processing time and model confidence tracking

## 📁 Project Structure

```
SatyaNetra/
├── satyanetra_backend/           # 🐍 Flask Backend
│   ├── app.py                   # Main Flask application
│   ├── requirements.txt         # Python dependencies
│   ├── static/heatmaps/        # Generated heatmap images
│   └── uploads/                # Temporary file storage
│
├── satyanetra_frontend/         # ⚛️ React Frontend
│   ├── src/
│   │   ├── App.jsx             # Main React component
│   │   ├── App.css             # Styling
│   │   └── index.js            # Entry point
│   ├── public/
│   │   └── index.html          # HTML template
│   └── package.json            # Node.js dependencies
│
└── models/                      # 🤖 AI Models
    └── mesonet.h5              # Pre-trained MesoNet weights
```

## 🚀 Quick Start Guide

### Prerequisites

- **Python 3.8+** with pip
- **Node.js 16+** with npm
- **8GB+ RAM** (recommended for video processing)
- **2GB+ free disk space**

### 1. Backend Setup

```bash
# Navigate to backend directory
cd satyanetra_backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create required directories
mkdir -p static/heatmaps uploads models
```

### 2. Model Setup

**Option A: Use Pre-trained MesoNet**
```bash
# Download MesoNet repository
git clone https://github.com/DariusAf/MesoNet.git

# Download pre-trained weights
# Place Meso4_DF.h5 in models/ directory
```

**Option B: Use Your Own Model**
```bash
# Place your trained model file as:
models/mesonet.h5
```

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd satyanetra_frontend

# Install dependencies
npm install
```

### 4. Start the System

**Terminal 1 - Backend:**
```bash
cd satyanetra_backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python app.py
```

**Terminal 2 - Frontend:**
```bash
cd satyanetra_frontend
npm start
```

**Access the Application:**
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`

## 🔧 Configuration

### Environment Variables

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

### Backend Configuration

Modify `app.py` configuration class:

```python
class Config:
    # File upload settings
    MAX_CONTENT_LENGTH = 200 * 1024 * 1024  # 200MB
    
    # Model settings
    CONFIDENCE_THRESHOLD = 0.5
    
    # Video processing
    VIDEO_FRAME_STEP = 10  # Extract every 10th frame
    MAX_FRAMES_TO_ANALYZE = 50
    SAMPLE_HEATMAPS_COUNT = 3
```

## 📡 API Reference

### Endpoints

#### `GET /`
Returns system information and available endpoints.

#### `GET /status`
Returns detailed system status including model health and configuration.

**Response:**
```json
{
  "service": "SatyaNetra",
  "status": "running",
  "model_loaded": true,
  "features": {
    "gradcam_heatmaps": true,
    "video_analysis": true,
    "textual_reasoning": true
  }
}
```

#### `POST /predict/image`
Analyzes uploaded image for deepfake content.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: File with key "file"

**Response:**
```json
{
  "label": "FAKE",
  "confidence": 0.91,
  "reason": "Detected blending artifacts around the mouth region with high activation in facial boundary areas.",
  "heatmap_url": "http://localhost:5000/static/heatmaps/heatmap_abc123.png",
  "processing_time_ms": 1250,
  "model_score": 0.91,
  "file_info": {
    "original_name": "test_image.jpg",
    "size_bytes": 2048576,
    "dimensions": "1920x1080"
  }
}
```

#### `POST /predict/video`
Analyzes uploaded video for deepfake content with frame-by-frame analysis.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: File with key "file"

**Response:**
```json
{
  "label": "FAKE",
  "confidence": 0.84,
  "fake_frame_ratio": 0.67,
  "reason": "Multiple frames show inconsistencies in eye blinking and lighting with temporal artifacts detected across 67% of analyzed frames.",
  "sample_heatmaps": [
    "http://localhost:5000/static/heatmaps/video_frame_abc123_10.png",
    "http://localhost:5000/static/heatmaps/video_frame_abc123_25.png",
    "http://localhost:5000/static/heatmaps/video_frame_abc123_40.png"
  ],
  "processing_time_ms": 15750,
  "frames_analyzed": 30,
  "fake_frames_count": 20,
  "avg_model_score": 0.72
}
```

## 🎨 Frontend Features

### Modern UI Components

- **Responsive Design**: Works seamlessly on desktop and mobile
- **Real-time Status**: Live server connection monitoring
- **Progress Tracking**: Visual progress bars during analysis
- **File Preview**: Preview uploaded media before analysis
- **Interactive Results**: Expandable sections with detailed information

### Analysis Visualization

- **Confidence Meters**: Visual confidence level indicators
- **Heatmap Display**: Interactive Grad-CAM visualization
- **Frame Statistics**: Detailed video analysis breakdowns
- **Recommendation System**: Clear guidance based on results

## 🧪 Testing the System

### 1. Test with Sample Images

```bash
# Download test images
curl -o test_real.jpg "https://example.com/real_image.jpg"
curl -o test_fake.jpg "https://example.com/fake_image.jpg"

# Test via API
curl -X POST -F "file=@test_real.jpg" http://localhost:5000/predict/image
```

### 2. Test with Sample Videos

```bash
# Test video analysis
curl -X POST -F "file=@test_video.mp4" http://localhost:5000/predict/video
```

### 3. Frontend Testing

1. Open `http://localhost:3000`
2. Select "Image Analysis" or "Video Analysis"
3. Upload a test file
4. Click "Analyze for Deepfakes"
5. Review results including heatmaps and explanations

## 🔍 Understanding Results

### Confidence Levels

- **90-100%**: Very High Confidence
- **70-89%**: High Confidence  
- **50-69%**: Moderate Confidence
- **30-49%**: Low Confidence
- **0-29%**: Very Low Confidence

### Grad-CAM Heatmaps

- **Red Regions**: High AI attention (suspicious areas)
- **Blue Regions**: Low AI attention (normal areas)
- **Yellow/Green**: Moderate attention levels

### Video Analysis Metrics

- **Fake Frame Ratio**: Percentage of frames classified as fake
- **Temporal Consistency**: Frame-to-frame consistency analysis
- **Sample Heatmaps**: Representative frames showing AI attention

## 🚀 Production Deployment

### Backend Deployment

```bash
# Install production server
pip install gunicorn

# Run with Gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app

# Or with Docker
docker build -t satyanetra-backend .
docker run -p 5000:5000 satyanetra-backend
```

### Frontend Deployment

```bash
# Build for production
npm run build

# Serve with nginx or deploy to:
# - Netlify
# - Vercel  
# - AWS S3 + CloudFront
# - Firebase Hosting
```

### Environment Setup

**Production Environment Variables:**
```env
FLASK_ENV=production
FLASK_DEBUG=False
MESONET_MODEL_PATH=/app/models/mesonet.h5
MAX_CONTENT_LENGTH=500000000
```

## 🔧 Troubleshooting

### Common Issues

#### 1. Model Loading Errors

**Symptoms:** "Model not loaded" in status
**Solutions:**
- Verify `mesonet.h5` file exists and is accessible
- Check TensorFlow installation: `python -c "import tensorflow; print(tensorflow.__version__)"`
- Ensure sufficient RAM (8GB+ recommended)

#### 2. Grad-CAM Generation Fails

**Symptoms:** No heatmap URLs in response
**Solutions:**
- Verify model has convolutional layers
- Check image preprocessing pipeline
- Ensure matplotlib and OpenCV are properly installed

#### 3. Video Processing Timeout

**Symptoms:** Long videos fail to process
**Solutions:**
- Reduce `MAX_FRAMES_TO_ANALYZE` in configuration
- Increase `VIDEO_FRAME_STEP` to sample fewer frames
- Use shorter test videos (< 1 minute)

#### 4. Frontend Connection Issues

**Symptoms:** "Server not reachable" error
**Solutions:**
- Verify Flask backend is running on port 5000
- Check CORS configuration in Flask app
- Ensure no firewall blocking localhost connections

### Performance Optimization

#### GPU Acceleration

```bash
# Install GPU-enabled TensorFlow
pip install tensorflow[and-cuda]

# Verify GPU detection
python -c "import tensorflow as tf; print(tf.config.list_physical_devices('GPU'))"
```

#### Memory Optimization

```python
# In app.py, add memory growth configuration
import tensorflow as tf

gpus = tf.config.experimental.list_physical_devices('GPU')
if gpus:
    tf.config.experimental.set_memory_growth(gpus[0], True)
```

## 📊 Advanced Features

### Custom Model Integration

Replace MesoNet with your own model:

```python
# In app.py, modify the MesoNetModel class
class CustomModel:
    def __init__(self, model_path):
        self.model = keras.models.load_model(model_path)
    
    def predict(self, img_array):
        return self.model.predict(img_array)
```

### Batch Processing

Add batch processing endpoint:

```python
@app.route('/predict/batch', methods=['POST'])
def predict_batch():
    # Process multiple files simultaneously
    files = request.files.getlist('files')
    results = []
    for file in files:
        # Process each file
        result = process_single_file(file)
        results.append(result)
    return jsonify({"results": results})
```

### Real-time Streaming

Implement WebSocket for real-time video analysis:

```python
from flask_socketio import SocketIO, emit

socketio = SocketIO(app, cors_allowed_origins="*")

@socketio.on('video_frame')
def handle_video_frame(data):
    # Process frame in real-time
    result = analyze_frame(data['frame'])
    emit('analysis_result', result)
```

## 📈 Monitoring & Analytics

### Logging Configuration

```python
import logging
from logging.handlers import RotatingFileHandler

# Configure detailed logging
handler = RotatingFileHandler('satyanetra.log', maxBytes=10000000, backupCount=3)
handler.setFormatter(logging.Formatter(
    '%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]'
))
app.logger.addHandler(handler)
app.logger.setLevel(logging.INFO)
```

### Performance Metrics

Track system performance:

```python
import time
from collections import defaultdict

metrics = defaultdict(list)

def track_performance(func):
    def wrapper(*args, **kwargs):
        start_time = time.time()
        result = func(*args, **kwargs)
        end_time = time.time()
        
        metrics[func.__name__].append(end_time - start_time)
        return result
    return wrapper
```

## 🤝 Contributing

### Development Setup

```bash
# Clone repository
git clone https://github.com/your-org/satyanetra.git
cd satyanetra

# Setup development environment
python -m venv dev_env
source dev_env/bin/activate
pip install -r requirements.txt
pip install -r requirements-dev.txt

# Install pre-commit hooks
pre-commit install
```

### Code Quality

```bash
# Format code
black satyanetra_backend/
prettier --write satyanetra_frontend/src/

# Run linting
flake8 satyanetra_backend/
eslint satyanetra_frontend/src/

# Run tests
pytest satyanetra_backend/tests/
npm test --prefix satyanetra_frontend/
```

## 📄 License & Credits

### License
This project is licensed under the MIT License - see the LICENSE file for details.

### Credits
- **MesoNet**: Original deepfake detection architecture
- **Grad-CAM**: Gradient-weighted Class Activation Mapping
- **TensorFlow/Keras**: Deep learning framework
- **React**: Frontend framework
- **Flask**: Backend web framework

### Citation

If you use SatyaNetra in your research, please cite:

```bibtex
@software{satyanetra2024,
  title={SatyaNetra: Advanced Deepfake Detection with Explainable AI},
  author={Your Name},
  year={2024},
  url={https://github.com/your-org/satyanetra}
}
```

---

## 🎉 Conclusion

**SatyaNetra** provides a complete, production-ready solution for deepfake detection with advanced explainability features. The system combines state-of-the-art AI detection with intuitive user interfaces and comprehensive analysis tools.

### Key Benefits:

- ✅ **High Accuracy**: MesoNet-based detection with proven performance
- ✅ **Explainable Results**: Grad-CAM heatmaps and textual reasoning
- ✅ **Comprehensive Analysis**: Support for both images and videos
- ✅ **Production Ready**: Scalable architecture with monitoring
- ✅ **User Friendly**: Modern React interface with real-time feedback
- ✅ **Extensible**: Modular design for easy customization

Start detecting deepfakes with confidence using SatyaNetra! 🚀
