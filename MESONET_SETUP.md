# 🤖 MesoNet Model Setup Guide

MesoNet is a deep learning model for deepfake detection that analyzes images and videos for AI-generated or manipulated content. This guide will help you set up MesoNet for the Factify project.

## 📋 Prerequisites

- **Python 3.8 - 3.11** (Required - TensorFlow compatibility)
- **Node.js 18+** (Already installed for Factify)
- **4GB+ RAM** (8GB+ recommended)
- **Optional: NVIDIA GPU** with CUDA support for faster processing

## 🚀 Quick Setup

### Step 1: Install Python Dependencies

```bash
# Install Python dependencies
pip install -r requirements.txt

# Or use pip3 if you have multiple Python versions
pip3 install -r requirements.txt
```

**Note:** If you encounter TensorFlow installation issues, try:
```bash
# For Python 3.11
pip install tensorflow==2.15.0

# For Python 3.8-3.10
pip install tensorflow==2.13.0

# For Apple Silicon Mac
pip install tensorflow-macos tensorflow-metal
```

### Step 2: Clone MesoNet Repository

```bash
# Clone the MesoNet repository
git clone https://github.com/DariusAf/MesoNet.git

# Or download from: https://github.com/DariusAf/MesoNet
```

**Note the path** where you cloned it. For example:
- Windows: `C:\Users\YourName\Projects\MesoNet`
- Mac/Linux: `/home/username/Projects/MesoNet`

### Step 3: Download Pre-trained Weights

You have several options:

#### Option A: Use Pre-trained Weights (Recommended)

Download from the MesoNet repository or community sources:

1. **Meso4 on DeepFake Dataset**
   - Download: [Meso4_DF weights](https://github.com/DariusAf/MesoNet/releases)
   - File: `Meso4_DF.h5`

2. **MesoInception4 weights**
   - File: `MesoInception4.h5`

3. Place the `.h5` file in your MesoNet directory (e.g., `MesoNet/weights/`)

#### Option B: Train Your Own (Advanced)

```bash
cd MesoNet
python train.py --dataset path/to/dataset
```

See MesoNet documentation for training instructions.

### Step 4: Configure Environment Variables

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and update the MesoNet configuration:

```env
# Set provider to mesonet
DEEPFAKE_PROVIDER=mesonet
DEEPFAKE_DETECTION_ENABLED=true

# Python executable path
MESONET_PYTHON=python
# Or use full path: C:/Python311/python.exe (Windows)
# Or: /usr/bin/python3 (Linux/Mac)

# Path to MesoNet repository
MESONET_REPO_DIR=C:/Users/YourName/Projects/MesoNet
# Or: /home/username/Projects/MesoNet (Linux/Mac)

# Path to weights file
MESONET_WEIGHTS=C:/Users/YourName/Projects/MesoNet/weights/Meso4_DF.h5
# Or: /home/username/Projects/MesoNet/weights/Meso4_DF.h5 (Linux/Mac)

# Tuning parameters (optional)
MESONET_FRAMES=16          # More frames = better accuracy, slower
MESONET_THRESHOLD=0.5      # Lower = more sensitive to fakes
```

### Step 5: Verify Setup

Check if MesoNet is configured correctly:

```bash
# Start the backend server
cd backend
npm run dev
```

Then visit: `http://localhost:8080/api/deepfake/status`

You should see:
```json
{
  "service": "Deepfake Detection Service",
  "status": "enabled",
  "provider": "mesonet",
  "readiness": {
    "mesonet": {
      "pythonAvailable": true,
      "repoExists": true,
      "weightsExists": true
    }
  }
}
```

### Step 6: Test Detection

You can test the deepfake detection using the API:

```bash
# Test with an image
curl -X POST http://localhost:8080/api/deepfake/analyze/image \
  -F "file=@path/to/test-image.jpg"

# Test with a video
curl -X POST http://localhost:8080/api/deepfake/analyze/video \
  -F "file=@path/to/test-video.mp4"

# Test with a URL
curl -X POST http://localhost:8080/api/deepfake/analyze/url \
  -H "Content-Type: application/json" \
  -d '{"url": "https://example.com/image.jpg"}'
```

## ⚙️ Advanced Configuration

### Tuning Parameters

#### MESONET_FRAMES
- **Default:** 16
- **Range:** 1-100
- **Impact:** More frames = better accuracy but slower processing
- **Recommendation:** 
  - Fast: 8-12 frames
  - Balanced: 16-24 frames
  - Accurate: 32+ frames

#### MESONET_THRESHOLD
- **Default:** 0.5
- **Range:** 0.0 - 1.0
- **Impact:** Lower threshold = more sensitive (more false positives)
- **Recommendation:**
  - Conservative: 0.7 (fewer false alarms)
  - Balanced: 0.5
  - Sensitive: 0.3 (catches more fakes)

#### MESONET_TIMEOUT_MS
- **Default:** 120000 (2 minutes)
- **Purpose:** Prevents hanging on large files
- **Recommendation:** Increase for very large videos

### Model Inversion

If your model outputs probability of "real" instead of "fake":

```env
MESONET_INVERT=1
```

### Multi-class Models

If using a custom model with multiple outputs:

```env
MESONET_OUTPUT_INDEX=0  # Use first output class
```

### Debug Mode

Enable detailed logging:

```env
DEBUG_MESONET=1
```

## 🎯 Usage in Factify

Once configured, MesoNet will automatically be used for:

1. **Image Analysis** - `/api/deepfake/analyze/image`
2. **Video Analysis** - `/api/deepfake/analyze/video`
3. **URL Analysis** - `/api/deepfake/analyze/url`

### Frontend Integration

The frontend pages already support MesoNet:
- **Detection Page** - Upload and analyze files
- **Activity Log** - View detection history
- **Blog** - Educational content about deepfakes

## 🔧 Troubleshooting

### Python Not Found

**Error:** `MesoNet process error: spawn python ENOENT`

**Solution:**
```bash
# Find your Python path
which python3  # Mac/Linux
where python   # Windows

# Update .env with full path
MESONET_PYTHON=/usr/local/bin/python3  # Example
```

### TensorFlow Import Error

**Error:** `ModuleNotFoundError: No module named 'tensorflow'`

**Solution:**
```bash
# Verify installation
python -c "import tensorflow; print(tensorflow.__version__)"

# Reinstall if needed
pip uninstall tensorflow
pip install tensorflow==2.13.0
```

### Weights Not Loading

**Error:** `load_weights error: Unable to open file`

**Solution:**
1. Verify the weights file exists at the specified path
2. Check file permissions
3. Ensure the path format is correct:
   - Windows: Use forward slashes `C:/path/to/weights.h5`
   - Or escape backslashes `C:\\path\\to\\weights.h5`

### Out of Memory

**Error:** Process killed or OOM error

**Solution:**
1. Reduce `MESONET_FRAMES` (try 8 or 12)
2. Process smaller files
3. Increase system RAM or swap
4. Use a machine with more resources

### Slow Processing

**Issue:** Takes too long to analyze files

**Solutions:**
1. Reduce `MESONET_FRAMES` (e.g., 8-12)
2. Use GPU acceleration (install `tensorflow-gpu`)
3. Reduce video resolution before processing
4. Increase `MESONET_TIMEOUT_MS` if needed

### Model Import Error

**Error:** `import error: No module named 'MesoNet'`

**Solution:**
1. Verify `MESONET_REPO_DIR` points to the correct directory
2. Ensure the MesoNet repository has the correct structure:
   ```
   MesoNet/
   ├── MesoNet.py  (or similar)
   ├── weights/
   └── ...
   ```

## 📊 Performance Benchmarks

### Processing Times (Approximate)

**Image (256x256):**
- CPU: 0.5-2 seconds
- GPU: 0.1-0.5 seconds

**Video (1080p, 30fps):**
- 8 frames: 5-15 seconds (CPU)
- 16 frames: 10-30 seconds (CPU)
- 32 frames: 20-60 seconds (CPU)
- With GPU: 2-5x faster

### Accuracy

- **DeepFake Dataset:** ~95-97% accuracy
- **FaceForensics++:** ~92-95% accuracy
- **Real-world content:** ~85-90% accuracy

**Note:** Accuracy varies based on:
- Quality of training data
- Type of deepfake technique
- Input quality
- Model configuration

## 🔐 Security Considerations

1. **File Size Limits:** Currently set to 100MB (configurable in code)
2. **Timeout Protection:** Prevents resource exhaustion
3. **Input Validation:** File types and formats are validated
4. **Sandboxing:** Python processes run isolated
5. **Cleanup:** Temporary files are automatically deleted

## 📚 Additional Resources

- **MesoNet Paper:** [MesoNet: a Compact Facial Video Forgery Detection Network](https://arxiv.org/abs/1809.00888)
- **MesoNet Repository:** https://github.com/DariusAf/MesoNet
- **TensorFlow Documentation:** https://www.tensorflow.org/install
- **Deepfake Detection Resources:** https://github.com/aerophile/awesome-deepfakes

## 🆘 Getting Help

If you encounter issues:

1. Check the `/api/deepfake/status` endpoint for diagnostics
2. Enable debug mode: `DEBUG_MESONET=1`
3. Review server logs for detailed error messages
4. Verify all paths are correct and files exist
5. Test Python/TensorFlow installation independently

## 📝 Alternative Providers

If MesoNet doesn't work for your setup, Factify supports other providers:

```env
# Use mock/local provider for testing
DEEPFAKE_PROVIDER=local
DEEPFAKE_DETECTION_ENABLED=true

# Or use commercial APIs (require API keys)
# DEEPFAKE_PROVIDER=microsoft
# DEEPFAKE_PROVIDER=sensity
# DEEPFAKE_PROVIDER=deepware
# DEEPFAKE_PROVIDER=reality-defender
```

## ✅ Next Steps

After setup:
1. ✅ Test the API endpoints
2. ✅ Try the frontend detection page
3. ✅ Adjust threshold for your use case
4. ✅ Monitor performance and accuracy
5. ✅ Consider adding more models for ensemble detection

---

**Happy Detecting! 🎭**
