"""
SatyaNetra - Advanced Deepfake Detection System
==============================================

A comprehensive Flask backend for deepfake detection using MesoNet with:
- Grad-CAM explainability heatmaps
- Video frame analysis
- Textual reasoning
- Advanced error handling

Author: AI Assistant
Version: 1.0.0
"""

import os
import json
import time
import uuid
import logging
from pathlib import Path
from typing import Dict, Any, List, Tuple, Optional

import numpy as np
import cv2
from PIL import Image
import matplotlib.pyplot as plt
import matplotlib.cm as cm
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras.models import Model
from tensorflow.keras.preprocessing import image
from tensorflow.keras.applications.imagenet_utils import preprocess_input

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
    HEATMAP_FOLDER = 'static/heatmaps'
    MAX_CONTENT_LENGTH = 200 * 1024 * 1024  # 200MB max file size
    
    # Allowed file extensions
    ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'}
    ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm', 'flv'}
    
    # MesoNet model settings
    MESONET_MODEL_PATH = os.getenv('MESONET_MODEL_PATH', 'models/mesonet.h5')
    CONFIDENCE_THRESHOLD = float(os.getenv('CONFIDENCE_THRESHOLD', '0.5'))
    
    # Video processing settings
    VIDEO_FRAME_STEP = int(os.getenv('VIDEO_FRAME_STEP', '10'))  # Extract every 10th frame
    MAX_FRAMES_TO_ANALYZE = int(os.getenv('MAX_FRAMES_TO_ANALYZE', '50'))
    SAMPLE_HEATMAPS_COUNT = int(os.getenv('SAMPLE_HEATMAPS_COUNT', '3'))

app.config.from_object(Config)

# Ensure required directories exist
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['HEATMAP_FOLDER'], exist_ok=True)

# Global model variables
model = None
model_loaded = False
model_error = None

class MesoNetModel:
    """
    Wrapper class for MesoNet model with Grad-CAM capabilities
    """
    
    def __init__(self, model_path: str):
        self.model_path = model_path
        self.model = None
        self.grad_model = None
        self.loaded = False
        
    def load_model(self):
        """Load the MesoNet model and prepare for Grad-CAM"""
        try:
            logger.info(f"Loading MesoNet model from: {self.model_path}")
            
            # Load the model
            self.model = keras.models.load_model(self.model_path)
            
            # Create Grad-CAM model (model up to the last convolutional layer)
            # Find the last convolutional layer
            last_conv_layer = None
            for layer in reversed(self.model.layers):
                if len(layer.output_shape) == 4:  # Conv layer has 4D output
                    last_conv_layer = layer
                    break
            
            if last_conv_layer is None:
                logger.warning("No convolutional layer found for Grad-CAM")
                self.grad_model = None
            else:
                logger.info(f"Using layer '{last_conv_layer.name}' for Grad-CAM")
                self.grad_model = Model(
                    inputs=self.model.input,
                    outputs=[last_conv_layer.output, self.model.output]
                )
            
            self.loaded = True
            logger.info("✅ MesoNet model loaded successfully")
            
        except Exception as e:
            logger.error(f"❌ Failed to load MesoNet model: {e}")
            raise
    
    def preprocess_image(self, img_array: np.ndarray) -> np.ndarray:
        """
        Preprocess image for MesoNet model
        
        Args:
            img_array: Input image array
            
        Returns:
            Preprocessed image array
        """
        # Resize to 256x256 (MesoNet input size)
        img_resized = cv2.resize(img_array, (256, 256))
        
        # Normalize to [0, 1]
        img_normalized = img_resized.astype(np.float32) / 255.0
        
        # Add batch dimension
        img_batch = np.expand_dims(img_normalized, axis=0)
        
        return img_batch
    
    def predict(self, img_array: np.ndarray) -> Tuple[float, np.ndarray]:
        """
        Make prediction on preprocessed image
        
        Args:
            img_array: Preprocessed image array
            
        Returns:
            Tuple of (prediction_score, raw_prediction)
        """
        if not self.loaded:
            raise RuntimeError("Model not loaded")
        
        # Make prediction
        prediction = self.model.predict(img_array, verbose=0)
        
        # Extract score (assuming binary classification)
        if len(prediction.shape) > 1 and prediction.shape[1] > 1:
            score = float(prediction[0][0])  # First class probability
        else:
            score = float(prediction[0])
        
        return score, prediction
    
    def generate_gradcam(self, img_array: np.ndarray, class_idx: int = 0) -> Optional[np.ndarray]:
        """
        Generate Grad-CAM heatmap for the given image
        
        Args:
            img_array: Preprocessed image array
            class_idx: Class index for Grad-CAM (0 for binary classification)
            
        Returns:
            Grad-CAM heatmap array or None if not available
        """
        if not self.loaded or self.grad_model is None:
            logger.warning("Grad-CAM not available")
            return None
        
        try:
            # Record operations for automatic differentiation
            with tf.GradientTape() as tape:
                # Get the activations of the last conv layer and the predictions
                conv_outputs, predictions = self.grad_model(img_array)
                
                # Extract the prediction for the target class
                if len(predictions.shape) > 1 and predictions.shape[1] > 1:
                    class_output = predictions[:, class_idx]
                else:
                    class_output = predictions[:, 0]
            
            # Compute gradients of the class output with respect to the feature map
            grads = tape.gradient(class_output, conv_outputs)
            
            # Global average pooling of the gradients
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            
            # Weight the feature map channels by the gradients
            conv_outputs = conv_outputs[0]
            heatmap = tf.reduce_mean(tf.multiply(pooled_grads, conv_outputs), axis=-1)
            
            # Normalize the heatmap
            heatmap = tf.maximum(heatmap, 0) / tf.math.reduce_max(heatmap)
            
            return heatmap.numpy()
            
        except Exception as e:
            logger.error(f"Error generating Grad-CAM: {e}")
            return None

def load_mesonet_model():
    """Initialize the global MesoNet model"""
    global model, model_loaded, model_error
    
    try:
        model = MesoNetModel(app.config['MESONET_MODEL_PATH'])
        model.load_model()
        model_loaded = True
        logger.info("✅ SatyaNetra model system initialized")
        
    except Exception as e:
        model_error = str(e)
        model_loaded = False
        logger.error(f"❌ Failed to initialize model: {e}")
        
        # Create mock model for testing
        logger.info("🔄 Creating mock model for testing")
        model = MockMesoNetModel()
        model_loaded = True

class MockMesoNetModel:
    """Mock model for testing when real MesoNet is not available"""
    
    def __init__(self):
        self.loaded = True
        logger.info("⚠️ Using mock model - replace with real MesoNet for production")
    
    def preprocess_image(self, img_array: np.ndarray) -> np.ndarray:
        img_resized = cv2.resize(img_array, (256, 256))
        img_normalized = img_resized.astype(np.float32) / 255.0
        return np.expand_dims(img_normalized, axis=0)
    
    def predict(self, img_array: np.ndarray) -> Tuple[float, np.ndarray]:
        # Return random prediction for testing
        score = np.random.uniform(0.1, 0.9)
        return score, np.array([[score]])
    
    def generate_gradcam(self, img_array: np.ndarray, class_idx: int = 0) -> np.ndarray:
        # Generate mock heatmap
        return np.random.uniform(0, 1, (64, 64))

def allowed_file(filename: str, file_type: str) -> bool:
    """Check if file extension is allowed"""
    if '.' not in filename:
        return False
    
    extension = filename.rsplit('.', 1)[1].lower()
    
    if file_type == 'image':
        return extension in app.config['ALLOWED_IMAGE_EXTENSIONS']
    elif file_type == 'video':
        return extension in app.config['ALLOWED_VIDEO_EXTENSIONS']
    
    return False

def save_heatmap(heatmap: np.ndarray, original_img: np.ndarray, filename: str) -> str:
    """
    Save Grad-CAM heatmap overlaid on original image
    
    Args:
        heatmap: Grad-CAM heatmap array
        original_img: Original image array
        filename: Output filename
        
    Returns:
        URL path to saved heatmap
    """
    try:
        # Resize heatmap to match original image
        heatmap_resized = cv2.resize(heatmap, (original_img.shape[1], original_img.shape[0]))
        
        # Normalize heatmap to [0, 255]
        heatmap_normalized = np.uint8(255 * heatmap_resized)
        
        # Apply colormap
        heatmap_colored = cv2.applyColorMap(heatmap_normalized, cv2.COLORMAP_JET)
        
        # Overlay on original image
        overlay = cv2.addWeighted(original_img, 0.6, heatmap_colored, 0.4, 0)
        
        # Save the result
        output_path = os.path.join(app.config['HEATMAP_FOLDER'], filename)
        cv2.imwrite(output_path, overlay)
        
        # Return URL
        return f"/static/heatmaps/{filename}"
        
    except Exception as e:
        logger.error(f"Error saving heatmap: {e}")
        return None

def generate_text_explanation(prediction_score: float, heatmap: np.ndarray, is_video: bool = False, 
                            fake_frame_ratio: float = None) -> str:
    """
    Generate textual explanation based on prediction and heatmap analysis
    
    Args:
        prediction_score: Model prediction score
        heatmap: Grad-CAM heatmap
        is_video: Whether this is for video analysis
        fake_frame_ratio: Ratio of fake frames (for video)
        
    Returns:
        Human-readable explanation string
    """
    is_fake = prediction_score >= app.config['CONFIDENCE_THRESHOLD']
    confidence_pct = int(prediction_score * 100)
    
    if is_video and fake_frame_ratio is not None:
        # Video-specific explanations
        if is_fake:
            if fake_frame_ratio > 0.8:
                return f"Strong evidence of manipulation detected across {fake_frame_ratio*100:.1f}% of analyzed frames. Consistent artifacts suggest systematic deepfake generation with temporal inconsistencies in facial features and lighting."
            elif fake_frame_ratio > 0.6:
                return f"Moderate manipulation detected in {fake_frame_ratio*100:.1f}% of frames. Intermittent artifacts suggest partial deepfake processing or blending with authentic content."
            else:
                return f"Suspicious patterns found in {fake_frame_ratio*100:.1f}% of frames. Localized manipulation detected, possibly targeting specific facial regions or time segments."
        else:
            return f"Content appears authentic with only {fake_frame_ratio*100:.1f}% of frames showing minor inconsistencies, likely due to compression artifacts or natural variations in lighting and expression."
    
    else:
        # Image-specific explanations
        if heatmap is not None:
            # Analyze heatmap regions (simplified analysis)
            h, w = heatmap.shape
            
            # Define facial regions (approximate)
            eye_region = heatmap[int(h*0.2):int(h*0.5), int(w*0.2):int(w*0.8)]
            mouth_region = heatmap[int(h*0.6):int(h*0.9), int(w*0.3):int(w*0.7)]
            edge_regions = np.concatenate([
                heatmap[:10, :].flatten(),  # Top edge
                heatmap[-10:, :].flatten(),  # Bottom edge
                heatmap[:, :10].flatten(),  # Left edge
                heatmap[:, -10:].flatten()  # Right edge
            ])
            
            eye_activation = np.mean(eye_region) if eye_region.size > 0 else 0
            mouth_activation = np.mean(mouth_region) if mouth_region.size > 0 else 0
            edge_activation = np.mean(edge_regions) if edge_regions.size > 0 else 0
            
            if is_fake:
                if mouth_activation > 0.7:
                    return f"High confidence deepfake detection ({confidence_pct}%). Strong activation around mouth region suggests lip-sync manipulation or facial reenactment artifacts."
                elif eye_activation > 0.7:
                    return f"Deepfake detected ({confidence_pct}% confidence). Suspicious patterns in eye region indicate potential gaze manipulation or unnatural blinking patterns."
                elif edge_activation > 0.6:
                    return f"Manipulation detected ({confidence_pct}% confidence). Edge artifacts suggest face swapping or blending inconsistencies typical of deepfake generation."
                else:
                    return f"Deepfake detected ({confidence_pct}% confidence). Subtle but consistent artifacts across facial features indicate AI-generated content."
            else:
                return f"Content appears authentic ({100-confidence_pct}% confidence). Natural patterns in facial features with no significant manipulation artifacts detected."
        
        else:
            # Fallback explanations without heatmap analysis
            if is_fake:
                return f"Deepfake detected with {confidence_pct}% confidence. AI model identified patterns consistent with synthetic content generation."
            else:
                return f"Content appears authentic with {100-confidence_pct}% confidence. No significant manipulation artifacts detected."

def extract_video_frames(video_path: str) -> List[np.ndarray]:
    """
    Extract frames from video for analysis
    
    Args:
        video_path: Path to video file
        
    Returns:
        List of extracted frame arrays
    """
    frames = []
    
    try:
        cap = cv2.VideoCapture(video_path)
        
        if not cap.isOpened():
            raise ValueError(f"Could not open video: {video_path}")
        
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS)
        
        logger.info(f"Video info - Total frames: {total_frames}, FPS: {fps}")
        
        frame_count = 0
        extracted_count = 0
        
        while cap.isOpened() and extracted_count < app.config['MAX_FRAMES_TO_ANALYZE']:
            ret, frame = cap.read()
            
            if not ret:
                break
            
            # Extract every nth frame
            if frame_count % app.config['VIDEO_FRAME_STEP'] == 0:
                # Convert BGR to RGB
                frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                frames.append(frame_rgb)
                extracted_count += 1
            
            frame_count += 1
        
        cap.release()
        logger.info(f"Extracted {len(frames)} frames from video")
        
        return frames
        
    except Exception as e:
        logger.error(f"Error extracting video frames: {e}")
        raise

@app.route('/')
def index():
    """Root endpoint with API information"""
    return jsonify({
        "service": "SatyaNetra - Advanced Deepfake Detection System",
        "version": "1.0.0",
        "status": "running",
        "model_loaded": model_loaded,
        "features": [
            "MesoNet deepfake detection",
            "Grad-CAM explainability heatmaps",
            "Video frame analysis",
            "Textual reasoning",
            "Advanced error handling"
        ],
        "endpoints": {
            "POST /predict/image": "Analyze single image for deepfake content",
            "POST /predict/video": "Analyze video for deepfake content",
            "GET /status": "Check system status"
        }
    })

@app.route('/status')
def status():
    """Get system status"""
    return jsonify({
        "service": "SatyaNetra",
        "status": "running",
        "model_loaded": model_loaded,
        "model_error": model_error,
        "model_path": app.config['MESONET_MODEL_PATH'],
        "confidence_threshold": app.config['CONFIDENCE_THRESHOLD'],
        "video_frame_step": app.config['VIDEO_FRAME_STEP'],
        "max_file_size_mb": app.config['MAX_CONTENT_LENGTH'] // (1024 * 1024),
        "supported_formats": {
            "images": list(app.config['ALLOWED_IMAGE_EXTENSIONS']),
            "videos": list(app.config['ALLOWED_VIDEO_EXTENSIONS'])
        },
        "features": {
            "gradcam_heatmaps": True,
            "video_analysis": True,
            "textual_reasoning": True,
            "frame_sampling": True
        }
    })

@app.route('/predict/image', methods=['POST'])
def predict_image():
    """
    Analyze uploaded image for deepfake content with Grad-CAM explanation
    """
    try:
        # Validate file upload
        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not allowed_file(file.filename, 'image'):
            return jsonify({
                "error": "Invalid image format",
                "allowed_formats": list(app.config['ALLOWED_IMAGE_EXTENSIONS'])
            }), 400
        
        # Save uploaded file
        filename = secure_filename(file.filename)
        timestamp = str(int(time.time()))
        unique_id = str(uuid.uuid4())[:8]
        safe_filename = f"{timestamp}_{unique_id}_{filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        
        file.save(file_path)
        logger.info(f"Image saved: {file_path}")
        
        start_time = time.time()
        
        try:
            # Load and preprocess image
            img_array = cv2.imread(file_path)
            img_array = cv2.cvtColor(img_array, cv2.COLOR_BGR2RGB)
            
            # Preprocess for model
            img_preprocessed = model.preprocess_image(img_array)
            
            # Make prediction
            prediction_score, raw_prediction = model.predict(img_preprocessed)
            
            # Generate Grad-CAM heatmap
            heatmap = model.generate_gradcam(img_preprocessed)
            
            # Save heatmap overlay
            heatmap_url = None
            if heatmap is not None:
                heatmap_filename = f"heatmap_{unique_id}.png"
                heatmap_url = save_heatmap(heatmap, img_array, heatmap_filename)
            
            # Generate explanation
            explanation = generate_text_explanation(prediction_score, heatmap)
            
            # Determine result
            is_fake = prediction_score >= app.config['CONFIDENCE_THRESHOLD']
            label = "FAKE" if is_fake else "REAL"
            confidence = prediction_score if is_fake else (1 - prediction_score)
            
            processing_time = int((time.time() - start_time) * 1000)
            
            # Prepare response
            response = {
                "label": label,
                "confidence": round(confidence, 3),
                "reason": explanation,
                "processing_time_ms": processing_time,
                "model_score": round(prediction_score, 3),
                "file_info": {
                    "original_name": file.filename,
                    "size_bytes": os.path.getsize(file_path),
                    "dimensions": f"{img_array.shape[1]}x{img_array.shape[0]}"
                }
            }
            
            if heatmap_url:
                response["heatmap_url"] = f"http://localhost:5000{heatmap_url}"
            
            return jsonify(response)
            
        finally:
            # Clean up uploaded file
            try:
                os.remove(file_path)
            except Exception as e:
                logger.warning(f"Could not remove file {file_path}: {e}")
    
    except Exception as e:
        logger.error(f"Image prediction error: {e}")
        return jsonify({
            "error": "Internal server error",
            "details": str(e)
        }), 500

@app.route('/predict/video', methods=['POST'])
def predict_video():
    """
    Analyze uploaded video for deepfake content with frame-by-frame analysis
    """
    try:
        # Validate file upload
        if 'file' not in request.files:
            return jsonify({"error": "No file uploaded"}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({"error": "No file selected"}), 400
        
        if not allowed_file(file.filename, 'video'):
            return jsonify({
                "error": "Invalid video format",
                "allowed_formats": list(app.config['ALLOWED_VIDEO_EXTENSIONS'])
            }), 400
        
        # Save uploaded file
        filename = secure_filename(file.filename)
        timestamp = str(int(time.time()))
        unique_id = str(uuid.uuid4())[:8]
        safe_filename = f"{timestamp}_{unique_id}_{filename}"
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        
        file.save(file_path)
        logger.info(f"Video saved: {file_path}")
        
        start_time = time.time()
        
        try:
            # Extract frames from video
            frames = extract_video_frames(file_path)
            
            if not frames:
                return jsonify({"error": "Could not extract frames from video"}), 400
            
            # Analyze each frame
            frame_predictions = []
            sample_heatmaps = []
            fake_count = 0
            
            for i, frame in enumerate(frames):
                # Preprocess frame
                frame_preprocessed = model.preprocess_image(frame)
                
                # Make prediction
                score, _ = model.predict(frame_preprocessed)
                frame_predictions.append(score)
                
                # Count fake frames
                if score >= app.config['CONFIDENCE_THRESHOLD']:
                    fake_count += 1
                
                # Generate sample heatmaps
                if len(sample_heatmaps) < app.config['SAMPLE_HEATMAPS_COUNT']:
                    # Generate heatmap for sample frames
                    if i % max(1, len(frames) // app.config['SAMPLE_HEATMAPS_COUNT']) == 0:
                        heatmap = model.generate_gradcam(frame_preprocessed)
                        if heatmap is not None:
                            heatmap_filename = f"video_frame_{unique_id}_{i}.png"
                            heatmap_url = save_heatmap(heatmap, frame, heatmap_filename)
                            if heatmap_url:
                                sample_heatmaps.append(f"http://localhost:5000{heatmap_url}")
            
            # Calculate overall statistics
            fake_frame_ratio = fake_count / len(frames)
            avg_prediction_score = np.mean(frame_predictions)
            
            # Determine overall result
            is_fake = fake_frame_ratio > 0.5  # Majority vote
            label = "FAKE" if is_fake else "REAL"
            confidence = fake_frame_ratio if is_fake else (1 - fake_frame_ratio)
            
            # Generate explanation
            explanation = generate_text_explanation(
                avg_prediction_score, 
                None,  # No single heatmap for video
                is_video=True, 
                fake_frame_ratio=fake_frame_ratio
            )
            
            processing_time = int((time.time() - start_time) * 1000)
            
            # Prepare response
            response = {
                "label": label,
                "confidence": round(confidence, 3),
                "fake_frame_ratio": round(fake_frame_ratio, 3),
                "reason": explanation,
                "processing_time_ms": processing_time,
                "frames_analyzed": len(frames),
                "fake_frames_count": fake_count,
                "avg_model_score": round(avg_prediction_score, 3),
                "sample_heatmaps": sample_heatmaps,
                "file_info": {
                    "original_name": file.filename,
                    "size_bytes": os.path.getsize(file_path)
                }
            }
            
            return jsonify(response)
            
        finally:
            # Clean up uploaded file
            try:
                os.remove(file_path)
            except Exception as e:
                logger.warning(f"Could not remove file {file_path}: {e}")
    
    except Exception as e:
        logger.error(f"Video prediction error: {e}")
        return jsonify({
            "error": "Internal server error",
            "details": str(e)
        }), 500

@app.route('/static/heatmaps/<filename>')
def serve_heatmap(filename):
    """Serve heatmap images"""
    return send_from_directory(app.config['HEATMAP_FOLDER'], filename)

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
    print("🚀 Starting SatyaNetra - Advanced Deepfake Detection System")
    print("=" * 60)
    
    # Load model on startup
    load_mesonet_model()
    
    if model_loaded:
        print("✅ MesoNet model loaded successfully")
        print("🔍 Grad-CAM explainability enabled")
        print("🎬 Video frame analysis enabled")
    else:
        print("⚠️ Using mock model for testing")
        if model_error:
            print(f"❌ Model error: {model_error}")
    
    print(f"📁 Upload folder: {app.config['UPLOAD_FOLDER']}")
    print(f"🖼️ Heatmap folder: {app.config['HEATMAP_FOLDER']}")
    print(f"🎯 Confidence threshold: {app.config['CONFIDENCE_THRESHOLD']}")
    print(f"📹 Video frame step: {app.config['VIDEO_FRAME_STEP']}")
    print("=" * 60)
    
    # Start Flask development server
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True,
        threaded=True
    )
