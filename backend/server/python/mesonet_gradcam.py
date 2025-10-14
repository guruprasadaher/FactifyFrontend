#!/usr/bin/env python3
"""
Enhanced MesoNet with Grad-CAM Heatmap Generation
================================================

This script extends the existing MesoNet inference to include Grad-CAM explainability
heatmaps for the Factify system.

Usage:
    python mesonet_gradcam.py --repo <path> --weights <path> --input <file> [options]

New Features:
    - Generates Grad-CAM heatmaps showing AI attention regions
    - Saves heatmap overlays to specified output directory
    - Returns heatmap URLs in JSON response
    - Supports both image and video analysis
"""

import argparse
import json
import sys
import os
import time
import uuid
import numpy as np
import cv2
import matplotlib.pyplot as plt
import matplotlib.cm as cm
from pathlib import Path


def parse_args():
    p = argparse.ArgumentParser()
    p.add_argument('--repo', required=True, help='Path to local MesoNet repo')
    p.add_argument('--weights', required=True, help='Path to pretrained weights (.h5)')
    p.add_argument('--input', required=True, help='Image or video path')
    p.add_argument('--output-dir', default='../uploads/heatmaps', help='Directory to save heatmaps')
    p.add_argument('--frames', default='16', help='Frames to sample for videos')
    p.add_argument('--threshold', default='0.5', help='Classification threshold')
    p.add_argument('--invert-prob', action='store_true', help='Invert predicted probability')
    p.add_argument('--output-index', type=int, default=None, help='Use this index for model output')
    p.add_argument('--base-url', default='http://localhost:8080', help='Base URL for heatmap serving')
    return p.parse_args()


def import_mesonet(repo_dir: str):
    """Import MesoNet from repository"""
    sys.path.insert(0, repo_dir)
    try:
        from MesoNet import Meso4
        return Meso4
    except Exception as e:
        print(f"[mesonet] import error: {e}", file=sys.stderr)
        sys.exit(2)


def import_tensorflow():
    """Import TensorFlow with error handling"""
    try:
        import tensorflow as tf
        from tensorflow import keras
        # Suppress TensorFlow warnings
        tf.get_logger().setLevel('ERROR')
        return tf, keras
    except ImportError as e:
        print(f"[mesonet] TensorFlow import error: {e}", file=sys.stderr)
        sys.exit(2)


def is_video(path_):
    """Check if file is a video based on extension"""
    ext = os.path.splitext(path_)[1].lower()
    return ext in ['.mp4', '.mov', '.mkv', '.webm', '.avi']


def preprocess_image(img, target_size=(256, 256)):
    """Preprocess image for MesoNet model"""
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    img = cv2.resize(img, target_size, interpolation=cv2.INTER_AREA)
    img = img.astype(np.float32) / 255.0
    return img


def generate_gradcam(model, img_array, class_idx=0, layer_name=None):
    """
    Generate Grad-CAM heatmap for the given image
    
    Args:
        model: Loaded MesoNet model
        img_array: Preprocessed image array (1, H, W, 3)
        class_idx: Class index for Grad-CAM
        layer_name: Name of the convolutional layer to use
        
    Returns:
        Heatmap array or None if generation fails
    """
    tf, keras = import_tensorflow()
    
    try:
        # Find the last convolutional layer if not specified
        if layer_name is None:
            for layer in reversed(model.layers):
                if len(layer.output_shape) == 4:  # Conv layer has 4D output
                    layer_name = layer.name
                    break
        
        if layer_name is None:
            print("[gradcam] No convolutional layer found", file=sys.stderr)
            return None
        
        # Create Grad-CAM model
        grad_model = keras.Model(
            inputs=model.input,
            outputs=[model.get_layer(layer_name).output, model.output]
        )
        
        # Record operations for automatic differentiation
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_array)
            
            # Extract the prediction for the target class
            if len(predictions.shape) > 1 and predictions.shape[1] > 1:
                class_output = predictions[:, class_idx]
            else:
                class_output = predictions[:, 0]
        
        # Compute gradients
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
        print(f"[gradcam] Error generating heatmap: {e}", file=sys.stderr)
        return None


def save_heatmap_overlay(original_img, heatmap, output_path, alpha=0.4):
    """
    Save Grad-CAM heatmap overlaid on original image
    
    Args:
        original_img: Original image array (H, W, 3)
        heatmap: Grad-CAM heatmap array
        output_path: Path to save the overlay
        alpha: Transparency of the heatmap overlay
        
    Returns:
        True if successful, False otherwise
    """
    try:
        # Resize heatmap to match original image
        heatmap_resized = cv2.resize(heatmap, (original_img.shape[1], original_img.shape[0]))
        
        # Normalize heatmap to [0, 255]
        heatmap_normalized = np.uint8(255 * heatmap_resized)
        
        # Apply colormap (red for high activation)
        heatmap_colored = cv2.applyColorMap(heatmap_normalized, cv2.COLORMAP_JET)
        
        # Convert original image to BGR for OpenCV
        if original_img.shape[2] == 3:  # RGB
            original_bgr = cv2.cvtColor(original_img, cv2.COLOR_RGB2BGR)
        else:
            original_bgr = original_img
        
        # Overlay heatmap on original image
        overlay = cv2.addWeighted(original_bgr, 1-alpha, heatmap_colored, alpha, 0)
        
        # Ensure output directory exists
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        
        # Save the result
        success = cv2.imwrite(output_path, overlay)
        
        if success:
            print(f"[gradcam] Heatmap saved to: {output_path}", file=sys.stderr)
        else:
            print(f"[gradcam] Failed to save heatmap to: {output_path}", file=sys.stderr)
        
        return success
        
    except Exception as e:
        print(f"[gradcam] Error saving heatmap: {e}", file=sys.stderr)
        return False


def analyze_image_with_gradcam(model, img_path, args):
    """Analyze single image and generate Grad-CAM heatmap"""
    # Load and preprocess image
    img = cv2.imread(img_path)
    if img is None:
        raise RuntimeError('Failed to read image')
    
    # Keep original for heatmap overlay
    original_img = img.copy()
    
    # Preprocess for model
    processed_img = preprocess_image(img)
    img_batch = np.expand_dims(processed_img, axis=0)
    
    # Make prediction
    raw = model.predict(img_batch, verbose=0)
    
    # Extract prediction score
    if hasattr(raw, 'shape') and len(getattr(raw, 'shape')) >= 2 and raw.shape[1] > 1:
        idx = args.output_index if args.output_index is not None else 0
        idx = max(0, min(int(idx), int(raw.shape[1]) - 1))
        prob_fake = float(raw[0][idx])
    else:
        prob_fake = float(raw[0][0])
    
    if args.invert_prob:
        prob_fake = 1.0 - prob_fake
    
    # Generate Grad-CAM heatmap
    heatmap = generate_gradcam(model, img_batch)
    heatmap_url = None
    
    if heatmap is not None:
        # Generate unique filename
        unique_id = str(uuid.uuid4())[:8]
        timestamp = str(int(time.time()))
        heatmap_filename = f"heatmap_{timestamp}_{unique_id}.png"
        heatmap_path = os.path.join(args.output_dir, heatmap_filename)
        
        # Save heatmap overlay
        if save_heatmap_overlay(original_img, heatmap, heatmap_path):
            heatmap_url = f"{args.base_url}/api/files/heatmap/{heatmap_filename}"
    
    return prob_fake, 1, heatmap_url


def analyze_video_with_gradcam(model, video_path, args):
    """Analyze video frames and generate sample Grad-CAM heatmaps"""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise RuntimeError('Failed to open video')
    
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)) or 0
    want = max(1, int(args.frames))
    idxs = np.linspace(0, max(0, total-1), num=want, dtype=int) if total > 0 else np.arange(want)
    
    probs = []
    heatmap_urls = []
    frames_processed = 0
    
    # Generate heatmaps for up to 3 sample frames
    sample_frame_indices = np.linspace(0, len(idxs)-1, num=min(3, len(idxs)), dtype=int)
    
    for i, frame_idx in enumerate(idxs):
        if total > 0:
            cap.set(cv2.CAP_PROP_POS_FRAMES, int(frame_idx))
        
        ok, frame = cap.read()
        if not ok or frame is None:
            continue
        
        # Keep original frame for heatmap
        original_frame = frame.copy()
        
        # Preprocess frame
        processed_frame = preprocess_image(frame)
        frame_batch = np.expand_dims(processed_frame, axis=0)
        
        # Make prediction
        raw = model.predict(frame_batch, verbose=0)
        
        if hasattr(raw, 'shape') and len(getattr(raw, 'shape')) >= 2 and raw.shape[1] > 1:
            idx = args.output_index if args.output_index is not None else 0
            idx = max(0, min(int(idx), int(raw.shape[1]) - 1))
            p = float(raw[0][idx])
        else:
            p = float(raw[0][0])
        
        if args.invert_prob:
            p = 1.0 - p
        
        probs.append(p)
        frames_processed += 1
        
        # Generate heatmap for sample frames
        if i in sample_frame_indices and len(heatmap_urls) < 3:
            heatmap = generate_gradcam(model, frame_batch)
            
            if heatmap is not None:
                # Generate unique filename
                unique_id = str(uuid.uuid4())[:8]
                timestamp = str(int(time.time()))
                heatmap_filename = f"video_heatmap_{timestamp}_{unique_id}_frame_{i}.png"
                heatmap_path = os.path.join(args.output_dir, heatmap_filename)
                
                # Save heatmap overlay
                if save_heatmap_overlay(original_frame, heatmap, heatmap_path):
                    heatmap_url = f"{args.base_url}/api/files/heatmap/{heatmap_filename}"
                    heatmap_urls.append(heatmap_url)
    
    cap.release()
    
    if frames_processed == 0:
        raise RuntimeError('No frames decoded')
    
    prob_fake = float(np.mean(probs)) if probs else 0.0
    
    return prob_fake, frames_processed, heatmap_urls


def main():
    t0 = time.time()
    args = parse_args()
    
    # Import MesoNet
    Meso4 = import_mesonet(args.repo)
    
    # Import required libraries
    import numpy as np
    import cv2
    
    # Build model and load weights
    model = Meso4()
    try:
        model.load_weights(args.weights)
    except Exception as e:
        print(f"[mesonet] load_weights error: {e}", file=sys.stderr)
        sys.exit(3)
    
    # Determine input type
    input_type = 'video' if is_video(args.input) else 'image'
    
    try:
        if input_type == 'image':
            prob_fake, frames_eval, heatmap_url = analyze_image_with_gradcam(model, args.input, args)
            heatmap_data = {"heatmap_url": heatmap_url} if heatmap_url else {}
        else:
            prob_fake, frames_eval, heatmap_urls = analyze_video_with_gradcam(model, args.input, args)
            heatmap_data = {"sample_heatmaps": heatmap_urls} if heatmap_urls else {}
        
    except Exception as e:
        print(f"[mesonet] inference error: {e}", file=sys.stderr)
        sys.exit(4)
    
    # Determine result
    threshold = float(args.threshold)
    label = 'fake' if prob_fake >= threshold else 'real'
    
    # Build output with heatmap information
    out = {
        "success": True,
        "label": label,
        "score": prob_fake,
        "threshold": threshold,
        "meta": {
            "inputType": input_type,
            "framesEvaluated": frames_eval,
            "processingTime": int((time.time() - t0) * 1000)
        }
    }
    
    # Add heatmap data
    out.update(heatmap_data)
    
    print(json.dumps(out))


if __name__ == '__main__':
    main()
