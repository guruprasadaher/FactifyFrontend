# 🔥 Grad-CAM Heatmap Integration - Setup Guide

Your Factify system now includes **Grad-CAM explainability heatmaps**! This guide will help you set up and use the new heatmap features.

## 🎯 What's New

### ✅ **Enhanced Backend**
- **New Python Script**: `backend/server/python/mesonet_gradcam.py` - Advanced MesoNet with Grad-CAM
- **Updated MesoNet Service**: Enhanced to generate visual heatmaps
- **New API Route**: `/api/files/heatmap/:filename` - Serves heatmap images
- **Enhanced Responses**: All deepfake analysis now includes heatmap URLs

### ✅ **Enhanced Frontend**
- **Heatmap Display**: Both `DeepfakeDetect.tsx` and `DetectionPage.tsx` now show heatmaps
- **Image Heatmaps**: Single heatmap overlay for image analysis
- **Video Heatmaps**: Multiple sample frame heatmaps for video analysis
- **Visual Explanations**: Clear descriptions of what heatmaps show

## 🚀 Setup Instructions

### 1. **Install Required Python Packages**

Your system needs additional Python packages for Grad-CAM generation:

```bash
# Navigate to your backend directory
cd backend

# Activate your Python environment (if using one)
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install required packages
pip install matplotlib opencv-python tensorflow
```

### 2. **Create Heatmaps Directory**

```bash
# Create the heatmaps directory
mkdir -p server/uploads/heatmaps

# On Windows:
mkdir server\uploads\heatmaps
```

### 3. **Verify MesoNet Setup**

Make sure your MesoNet model and repository are properly configured:

```bash
# Check your .env file has these settings:
MESONET_PYTHON=python
MESONET_REPO_DIR=D:/MesoNet  # Path to your MesoNet repository
MESONET_WEIGHTS=D:/MesoNet/weights/Meso4_DF.h5  # Path to model weights
```

### 4. **Test the System**

1. **Start your backend** (if not already running):
   ```bash
   npm run dev
   ```

2. **Upload a test image or video** through your Factify interface

3. **Look for heatmaps** in the analysis results - you should now see:
   - 🔥 **Grad-CAM Heatmap** section for images
   - 🎬 **Video Frame Heatmaps** section for videos

## 🔍 How Heatmaps Work

### **For Images:**
- **Red areas**: High AI attention - suspicious regions
- **Blue areas**: Low AI attention - normal regions  
- **Yellow/Orange**: Moderate attention levels

### **For Videos:**
- **Sample frames**: Up to 3 representative frames from the video
- **Temporal analysis**: Shows how AI attention changes over time
- **Frame-by-frame**: Each heatmap represents a different time point

## 📁 File Locations

### **Generated Heatmaps:**
```
backend/server/uploads/heatmaps/
├── heatmap_1729123456_abc12345.png     # Image heatmaps
├── video_heatmap_1729123456_def67890_frame_0.png  # Video frame heatmaps
└── video_heatmap_1729123456_def67890_frame_1.png
```

### **New/Modified Files:**
```
backend/
├── server/
│   ├── python/
│   │   └── mesonet_gradcam.py          # NEW: Enhanced MesoNet script
│   ├── services/
│   │   └── mesonetService.ts           # UPDATED: Added Grad-CAM support
│   ├── routes/
│   │   ├── files.ts                    # UPDATED: Added heatmap serving
│   │   └── deepfakeDetection.ts        # UPDATED: Include heatmap URLs
│   └── uploads/
│       └── heatmaps/                   # NEW: Heatmap storage directory
│
frontend/client/pages/
├── DeepfakeDetect.tsx                  # UPDATED: Heatmap display
└── DetectionPage.tsx                   # UPDATED: Advanced heatmap display
```

## 🛠️ Troubleshooting

### **Issue: "No heatmaps generated"**
**Solutions:**
- Check that `matplotlib` and `opencv-python` are installed
- Verify MesoNet model path is correct
- Ensure `server/uploads/heatmaps/` directory exists and is writable

### **Issue: "Heatmap images not loading"**
**Solutions:**
- Check browser console for 404 errors
- Verify heatmap files exist in `server/uploads/heatmaps/`
- Ensure `/api/files/heatmap/:filename` route is working

### **Issue: "Python script fails"**
**Solutions:**
- Check Python environment has all required packages
- Verify TensorFlow installation: `python -c "import tensorflow; print(tensorflow.__version__)"`
- Check MesoNet repository path and model weights exist

### **Issue: "Analysis takes too long"**
**Solutions:**
- Heatmap generation adds ~2-5 seconds to processing time
- For videos, reduce frame sampling in MesoNet configuration
- Consider using GPU acceleration for faster processing

## 🎨 Customization Options

### **Adjust Heatmap Colors:**
Edit `mesonet_gradcam.py` line ~332:
```python
# Change colormap (options: COLORMAP_JET, COLORMAP_HOT, COLORMAP_VIRIDIS)
heatmap_colored = cv2.applyColorMap(heatmap_normalized, cv2.COLORMAP_JET)
```

### **Change Heatmap Transparency:**
Edit `mesonet_gradcam.py` line ~348:
```python
# Adjust alpha value (0.0 = transparent, 1.0 = opaque)
overlay = cv2.addWeighted(original_bgr, 1-alpha, heatmap_colored, alpha, 0)
```

### **Modify Sample Frame Count:**
Edit your environment variables:
```env
# Number of sample heatmaps for videos (default: 3)
SAMPLE_HEATMAPS_COUNT=5
```

## 📊 API Response Format

### **Image Analysis (Updated):**
```json
{
  "success": true,
  "deepfakeAnalysis": {
    "isDeepfake": true,
    "confidence": 85,
    "provider": "mesonet",
    "analysis": "Detected manipulation in facial region...",
    "heatmapUrl": "http://localhost:8080/api/files/heatmap/heatmap_123456789_abc123.png"
  }
}
```

### **Video Analysis (Updated):**
```json
{
  "success": true,
  "deepfakeAnalysis": {
    "isDeepfake": true,
    "confidence": 78,
    "provider": "mesonet", 
    "analysis": "Multiple frames show inconsistencies...",
    "sampleHeatmaps": [
      "http://localhost:8080/api/files/heatmap/video_heatmap_123456789_def456_frame_0.png",
      "http://localhost:8080/api/files/heatmap/video_heatmap_123456789_def456_frame_1.png",
      "http://localhost:8080/api/files/heatmap/video_heatmap_123456789_def456_frame_2.png"
    ]
  }
}
```

## 🎉 Benefits of Grad-CAM Integration

### **🔍 Explainable AI**
- **Transparency**: See exactly where the AI detected suspicious patterns
- **Trust**: Users can verify AI decisions with visual evidence
- **Education**: Learn what deepfake artifacts look like

### **🎯 Improved Accuracy**
- **Validation**: Heatmaps help validate AI decisions
- **False Positive Detection**: Identify when AI focuses on irrelevant areas
- **Model Debugging**: Understand model behavior and potential biases

### **👥 User Experience**
- **Visual Feedback**: Intuitive red/blue heatmap visualization
- **Detailed Analysis**: Frame-by-frame analysis for videos
- **Professional Reports**: Enhanced reporting with visual evidence

---

## 🚀 You're All Set!

Your Factify system now includes state-of-the-art explainable AI with Grad-CAM heatmaps! 

**Next time you analyze media:**
1. Upload an image or video as usual
2. Wait for analysis to complete
3. **Look for the new heatmap sections** in the results
4. **Examine the red areas** to see what the AI detected as suspicious

The heatmaps will help you and your users understand **why** the AI made its decision, making your deepfake detection system more transparent and trustworthy! 🔥✨
