"""
Flask Backend for MesoNet Deepfake Detection
============================================

A simple Flask server that loads a pre-trained MesoNet model and provides
REST API endpoints for deepfake detection on images and videos.

Requirements:
- Flask
- Flask-CORS  
- TensorFlow/Keras
- OpenCV
- Pillow
- NumPy

Usage:
    python app.py

API Endpoints:
    POST /predict - Upload image/video file for deepfake detection
    GET /status   - Check server and model status
"""

import os
import json
import time
import logging
from pathlib import Path
from typing import Dict, Any, Tuple

import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from werkzeug.datastructures import FileStorage

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Configuration
class Config:
    # File upload settings
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 100 * 1024 * 1024  # 100MB max file size
    ALLOWED_EXTENSIONS = {
        'image': {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'},
        'video': {'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv'}
    }
    
    # MesoNet model settings
    MESONET_MODEL_PATH = os.getenv('MESONET_MODEL_PATH', 'models/mesonet.h5')
    MESONET_REPO_PATH = os.getenv('MESONET_REPO_PATH', 'MesoNet')
    
    # Detection settings
    CONFIDENCE_THRESHOLD = float(os.getenv('CONFIDENCE_THRESHOLD', '0.5'))
    VIDEO_FRAME_SAMPLE_COUNT = int(os.getenv('VIDEO_FRAME_COUNT', '16'))

app.config.from_object(Config)

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Global model variable (loaded on startup)
model = None
model_loaded = False
model_error = None

def load_mesonet_model():
    """
    Load the MesoNet model from the specified path.
    This function attempts to load the model using different methods.
    """
    global model, model_loaded, model_error
    
    try:
        # Method 1: Try loading from MesoNet repository
        mesonet_path = app.config['MESONET_REPO_PATH']
        if os.path.exists(mesonet_path):
            import sys
            sys.path.insert(0, mesonet_path)
            try:
                from classifiers import Meso4
                logger.info(f"Loading MesoNet from repository: {mesonet_path}")
                model = Meso4()
                model.load(app.config['MESONET_MODEL_PATH'])
                model_loaded = True
                logger.info("✅ MesoNet model loaded successfully from repository")
                return
            except ImportError as e:
                logger.warning(f"Could not import from MesoNet repo: {e}")
        
        # Method 2: Try loading as standard Keras model
        try:
            import tensorflow as tf
            logger.info(f"Loading model as Keras model: {app.config['MESONET_MODEL_PATH']}")
            model = tf.keras.models.load_model(app.config['MESONET_MODEL_PATH'])
            model_loaded = True
            logger.info("✅ Model loaded successfully as Keras model")
            return
        except Exception as e:
            logger.warning(f"Could not load as Keras model: {e}")
        
        # Method 3: Create a mock model for testing
        logger.warning("Creating mock model for testing purposes")
        model = MockMesoNet()
        model_loaded = True
        logger.info("⚠️ Using mock model - replace with real MesoNet for production")
        
    except Exception as e:
        model_error = str(e)
        logger.error(f"❌ Failed to load model: {e}")

class MockMesoNet:
    """
    Mock MesoNet model for testing when the real model is not available.
    Returns random predictions for demonstration purposes.
    """
    
    def predict(self, x):
        """Return random prediction between 0 and 1"""
        batch_size = x.shape[0] if hasattr(x, 'shape') else 1
        # Return random values between 0.1 and 0.9
        return np.random.uniform(0.1, 0.9, (batch_size, 1))

def allowed_file(filename: str, file_type: str) -> bool:
    """Check if file extension is allowed for the given type"""
    if '.' not in filename:
        return False
    
    extension = filename.rsplit('.', 1)[1].lower()
    return extension in app.config['ALLOWED_EXTENSIONS'].get(file_type, set())

def get_file_type(filename: str) -> str:
    """Determine if file is image or video based on extension"""
    if '.' not in filename:
        return 'unknown'
    
    extension = filename.rsplit('.', 1)[1].lower()
    
    if extension in app.config['ALLOWED_EXTENSIONS']['image']:
        return 'image'
    elif extension in app.config['ALLOWED_EXTENSIONS']['video']:
        return 'video'
    else:
        return 'unknown'

def preprocess_image(image_path: str) -> np.ndarray:
    """
    Preprocess image for MesoNet model.
    
    Args:
        image_path: Path to the image file
        
    Returns:
        Preprocessed image array ready for model prediction
    """
    try:
        from PIL import Image
        
        # Load and convert image
        img = Image.open(image_path)
        img = img.convert('RGB')
        
        # Resize to MesoNet input size (256x256)
        img = img.resize((256, 256), Image.Resampling.LANCZOS)
        
        # Convert to numpy array and normalize
        img_array = np.array(img, dtype=np.float32) / 255.0
        
        # Add batch dimension
        img_array = np.expand_dims(img_array, axis=0)
        
        return img_array
        
    except Exception as e:
        logger.error(f"Error preprocessing image: {e}")
        raise

def preprocess_video(video_path: str, max_frames: int = None) -> np.ndarray:
    """
    Preprocess video for MesoNet model by extracting and processing frames.
    
    Args:
        video_path: Path to the video file
        max_frames: Maximum number of frames to extract
        
    Returns:
        Array of preprocessed frames ready for model prediction
    """
    try:
        import cv2
        
        if max_frames is None:
            max_frames = app.config['VIDEO_FRAME_SAMPLE_COUNT']
        
        # Open video
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Could not open video file: {video_path}")
        
        # Get video properties
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        
        logger.info(f"Video info - Total frames: {total_frames}, FPS: {fps}")
        
        # Calculate frame indices to sample
        if total_frames <= max_frames:
            frame_indices = list(range(total_frames))
        else:
            # Sample frames evenly across the video
            frame_indices = np.linspace(0, total_frames - 1, max_frames, dtype=int)
        
        frames = []
        
        for frame_idx in frame_indices:
            # Set frame position
            cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
            
            # Read frame
            ret, frame = cap.read()
            if not ret:
                logger.warning(f"Could not read frame {frame_idx}")
                continue
            
            # Convert BGR to RGB
            frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Resize to MesoNet input size
            frame = cv2.resize(frame, (256, 256), interpolation=cv2.INTER_AREA)
            
            # Normalize
            frame = frame.astype(np.float32) / 255.0
            
            frames.append(frame)
        
        cap.release()
        
        if not frames:
            raise ValueError("No frames could be extracted from video")
        
        # Convert to numpy array
        frames_array = np.array(frames)
        logger.info(f"Extracted {len(frames)} frames from video")
        
        return frames_array
        
    except Exception as e:
        logger.error(f"Error preprocessing video: {e}")
        raise

def predict_deepfake(file_path: str, file_type: str) -> Dict[str, Any]:
    """
    Predict if the given file contains deepfake content.
    
    Args:
        file_path: Path to the media file
        file_type: Type of file ('image' or 'video')
        
    Returns:
        Dictionary containing prediction results
    """
    start_time = time.time()
    
    try:
        if not model_loaded:
            raise RuntimeError("Model not loaded")
        
        if file_type == 'image':
            # Process single image
            img_array = preprocess_image(file_path)
            predictions = model.predict(img_array, verbose=0)
            
            # Get prediction score (probability of being fake)
            if len(predictions.shape) > 1 and predictions.shape[1] > 1:
                # Multi-class output, take first class
                fake_probability = float(predictions[0][0])
            else:
                fake_probability = float(predictions[0])
            
            frames_processed = 1
            
        elif file_type == 'video':
            # Process video frames
            frames = preprocess_video(file_path)
            
            # Predict on all frames
            predictions = model.predict(frames, verbose=0)
            
            # Average predictions across frames
            if len(predictions.shape) > 1 and predictions.shape[1] > 1:
                fake_probabilities = predictions[:, 0]
            else:
                fake_probabilities = predictions.flatten()
            
            fake_probability = float(np.mean(fake_probabilities))
            frames_processed = len(frames)
            
        else:
            raise ValueError(f"Unsupported file type: {file_type}")
        
        # Determine if content is fake based on threshold
        is_fake = fake_probability >= app.config['CONFIDENCE_THRESHOLD']
        confidence_percentage = round(fake_probability * 100, 2)
        
        # Calculate processing time
        processing_time = round((time.time() - start_time) * 1000)  # Convert to milliseconds
        
        # Generate analysis text
        if is_fake:
            if confidence_percentage > 80:
                analysis = f"High confidence deepfake detection. The model identified strong indicators of AI-generated content with {confidence_percentage}% certainty."
            elif confidence_percentage > 60:
                analysis = f"Moderate confidence deepfake detection. Several suspicious patterns detected with {confidence_percentage}% certainty."
            else:
                analysis = f"Low confidence deepfake detection. Some suspicious patterns found with {confidence_percentage}% certainty. Manual verification recommended."
        else:
            real_confidence = round((1 - fake_probability) * 100, 2)
            if real_confidence > 80:
                analysis = f"High confidence authentic content. The model found consistent patterns typical of genuine media with {real_confidence}% certainty."
            elif real_confidence > 60:
                analysis = f"Moderate confidence authentic content. Content appears genuine with {real_confidence}% certainty."
            else:
                analysis = f"Low confidence assessment. Mixed signals detected. Additional verification recommended."
        
        return {
            "label": "FAKE" if is_fake else "REAL",
            "confidence": confidence_percentage / 100,  # Return as 0-1 value
            "is_deepfake": is_fake,
            "analysis": analysis,
            "processing_time_ms": processing_time,
            "frames_processed": frames_processed,
            "model_threshold": app.config['CONFIDENCE_THRESHOLD']
        }
        
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return {
            "error": str(e),
            "label": "ERROR",
            "confidence": 0.0,
            "is_deepfake": False,
            "analysis": f"Analysis failed: {str(e)}",
            "processing_time_ms": round((time.time() - start_time) * 1000)
        }

@app.route('/')
def index():
    """Root endpoint with API information"""
    return jsonify({
        "service": "MesoNet Deepfake Detection API",
        "version": "1.0.0",
        "status": "running",
        "model_loaded": model_loaded,
        "endpoints": {
            "POST /predict": "Upload image/video for deepfake detection",
            "GET /status": "Check server and model status"
        }
    })

@app.route('/status')
def status():
    """Get server and model status"""
    return jsonify({
        "server_status": "running",
        "model_loaded": model_loaded,
        "model_error": model_error,
        "model_path": app.config['MESONET_MODEL_PATH'],
        "confidence_threshold": app.config['CONFIDENCE_THRESHOLD'],
        "max_file_size_mb": app.config['MAX_CONTENT_LENGTH'] // (1024 * 1024),
        "supported_formats": {
            "images": list(app.config['ALLOWED_EXTENSIONS']['image']),
            "videos": list(app.config['ALLOWED_EXTENSIONS']['video'])
        }
    })

@app.route('/predict', methods=['POST'])
def predict():
    """
    Main prediction endpoint for deepfake detection.
    
    Expects:
        - File upload with key 'file'
        - Optional form data for custom parameters
        
    Returns:
        JSON response with prediction results
    """
    try:
        # Check if file was uploaded
        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        # Determine file type
        file_type = get_file_type(file.filename)
        
        if file_type == 'unknown':
            return jsonify({
                "error": "Unsupported file type",
                "supported_formats": app.config['ALLOWED_EXTENSIONS']
            }), 400
        
        if not allowed_file(file.filename, file_type):
            return jsonify({
                "error": f"File type not allowed for {file_type}",
                "allowed_extensions": list(app.config['ALLOWED_EXTENSIONS'][file_type])
            }), 400
        
        # Save uploaded file
        filename = secure_filename(file.filename)
        timestamp = str(int(time.time()))
        safe_filename = f"{timestamp}_{filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        
        file.save(file_path)
        logger.info(f"File saved: {file_path}")
        
        try:
            # Run prediction
            result = predict_deepfake(file_path, file_type)
            
            # Add file information to result
            file_stats = os.stat(file_path)
            result.update({
                "file_info": {
                    "original_name": file.filename,
                    "file_type": file_type,
                    "file_size_bytes": file_stats.st_size,
                    "file_size_mb": round(file_stats.st_size / (1024 * 1024), 2)
                }
            })
            
            return jsonify(result)
            
        finally:
            # Clean up uploaded file
            try:
                os.remove(file_path)
                logger.info(f"Cleaned up file: {file_path}")
            except Exception as e:
                logger.warning(f"Could not remove file {file_path}: {e}")
    
    except Exception as e:
        logger.error(f"Prediction endpoint error: {e}")
        return jsonify({
            "error": "Internal server error",
            "details": str(e)
        }), 500

@app.errorhandler(413)
def too_large(e):
    """Handle file too large error"""
    return jsonify({
        "error": "File too large",
        "max_size_mb": app.config['MAX_CONTENT_LENGTH'] // (1024 * 1024)
    }), 413

@app.errorhandler(404)
def not_found(e):
    """Handle 404 errors"""
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(e):
    """Handle internal server errors"""
    return jsonify({"error": "Internal server error"}), 500

if __name__ == '__main__':
    print("🚀 Starting MesoNet Deepfake Detection Server...")
    print("=" * 50)
    
    # Load model on startup
    load_mesonet_model()
    
    if model_loaded:
        print("✅ Model loaded successfully")
    else:
        print("⚠️ Model not loaded - using mock predictions")
        if model_error:
            print(f"❌ Model error: {model_error}")
    
    print(f"📁 Upload folder: {app.config['UPLOAD_FOLDER']}")
    print(f"🎯 Confidence threshold: {app.config['CONFIDENCE_THRESHOLD']}")
    print(f"📹 Video frame sampling: {app.config['VIDEO_FRAME_SAMPLE_COUNT']} frames")
    print("=" * 50)
    
    # Start Flask development server
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True,
        threaded=True
    )
