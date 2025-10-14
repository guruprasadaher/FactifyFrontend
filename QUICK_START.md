# ⚡ Quick Start Guide - Factify with MesoNet

## 🎯 Current Status

Your Factify application has been configured with MesoNet support. Here's what you need to do:

## ✅ What's Already Done

- ✅ Fixed TensorFlow version compatibility
- ✅ Fixed setup script ES module issues  
- ✅ Fixed frontend confidence display logic
- ✅ Created comprehensive documentation
- ✅ Backend is ready for MesoNet integration

## 🚀 3 Simple Steps to Get Started

### Option A: Use Mock Provider (Test Immediately)

**No setup required** - the app works right now with simulated results:

1. **Start the server:**
   ```bash
   npm run dev
   ```

2. **Open your browser:**
   ```
   http://localhost:8080
   ```

3. **Test it:**
   - Go to Detection page
   - Upload any image/video
   - See simulated results

**Note:** Mock provider gives random results. For real detection, follow Option B.

---

### Option B: Use MesoNet (Real AI Detection)

**Setup time: ~15-20 minutes**

#### Step 1: Install Python Dependencies (5 min)

```bash
pip install -r requirements.txt
```

Wait for TensorFlow and OpenCV to install.

#### Step 2: Get MesoNet (5 min)

```bash
# Clone the repository
git clone https://github.com/DariusAf/MesoNet.git

# Note the path where you cloned it
# Example: D:\Projects\MesoNet
```

#### Step 3: Get Weights File (5 min)

You need a pre-trained `.h5` weights file. Options:

**A. Download from research:**
- Search: "MesoNet pretrained weights download"
- Look for: `Meso4.h5` or `MesoInception4.h5`
- Common sources: GitHub releases, research papers, Kaggle

**B. Use existing if you have:**
- Any `.h5` file trained for MesoNet architecture

Place it in the MesoNet directory (e.g., `D:\Projects\MesoNet\weights\Meso4.h5`)

#### Step 4: Configure Environment (2 min)

Edit your `.env` file (create if doesn't exist):

```env
# Enable MesoNet
DEEPFAKE_PROVIDER=mesonet
DEEPFAKE_DETECTION_ENABLED=true

# Paths (ADJUST THESE TO YOUR ACTUAL PATHS)
MESONET_PYTHON=python
MESONET_REPO_DIR=D:/Projects/MesoNet
MESONET_WEIGHTS=D:/Projects/MesoNet/weights/Meso4.h5

# Settings (optional - these are defaults)
MESONET_FRAMES=16
MESONET_THRESHOLD=0.5
```

**Important:** Use forward slashes `/` even on Windows!

#### Step 5: Test It! (1 min)

```bash
# Start server
npm run dev

# Visit status page
# http://localhost:8080/api/deepfake/status
```

Look for:
```json
{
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

All three should be `true` ✅

---

## 🧪 Testing Your Setup

### Browser Test (Easiest)

1. Visit: `http://localhost:8080/detection`
2. Upload an image or video
3. Click "Analyze"
4. Check results:
   - Prediction: Fake or Authentic
   - Confidence: Reasonable percentage (not always 100%)
   - Provider: Should show "mesonet" (or "local" if using mock)

### API Test (Advanced)

```bash
# Check service status
curl http://localhost:8080/api/deepfake/status

# Test with an image (replace path)
curl -X POST http://localhost:8080/api/deepfake/analyze/image \
  -F "image=@path/to/your/test-image.jpg"
```

---

## 🎓 Understanding Results

### Confidence Percentages

The app shows confidence in the **prediction made**:

✅ **Fake with 85% confidence** = Model is 85% sure it's fake
✅ **Authentic with 92% confidence** = Model is 92% sure it's authentic

### Example Results

**High Confidence Fake:**
```
Prediction: Likely Fake
Confidence: 87%
Provider: mesonet
Analysis: MesoNet detected strong indicators of AI-generated content...
```

**High Confidence Authentic:**
```
Prediction: Likely Authentic
Confidence: 95%
Provider: mesonet
Analysis: MesoNet analysis indicates this appears to be authentic content...
```

**Low Confidence (Uncertain):**
```
Prediction: Likely Authentic
Confidence: 55%
Provider: mesonet
Analysis: MesoNet detected some suspicious patterns...
```

---

## ⚙️ Tuning for Better Results

Edit `.env` to adjust:

### For Higher Accuracy (Slower)
```env
MESONET_FRAMES=32      # More frames analyzed
MESONET_THRESHOLD=0.6  # More conservative
```

### For Faster Processing
```env
MESONET_FRAMES=8       # Fewer frames
MESONET_THRESHOLD=0.5  # Balanced
```

### For More Sensitivity
```env
MESONET_THRESHOLD=0.3  # Catches more fakes (more false positives)
```

---

## 🆘 Troubleshooting

### Problem: Server won't start

```bash
# Check if port is in use
# Try a different port in .env:
PORT=8081

# Restart
npm run dev
```

### Problem: "Python not found"

```env
# Use full path in .env:
MESONET_PYTHON=C:/Python311/python.exe
```

### Problem: "Weights not loading"

Check:
1. File exists at the path
2. Path uses forward slashes `/`
3. File has `.h5` extension

### Problem: Results seem random

You're probably using the mock provider. Check:
1. `.env` has `DEEPFAKE_PROVIDER=mesonet`
2. Visit `/api/deepfake/status` - should say `"provider": "mesonet"`
3. All readiness checks are `true`

---

## 📚 Full Documentation

- **SETUP_NEXT_STEPS.md** - Detailed setup guide
- **MESONET_SETUP.md** - Complete MesoNet documentation (400+ lines)
- **FIXES_APPLIED.md** - Technical details of fixes
- **.env.example** - All configuration options

---

## 🎯 Recommended Workflow

### For Development/Testing:
1. Use mock provider (`DEEPFAKE_PROVIDER=local`)
2. No setup needed
3. Fast results
4. Good for UI testing

### For Real Detection:
1. Set up MesoNet (one-time setup)
2. Configure `.env` properly
3. Restart server
4. Real AI-powered detection

---

## ✨ You're Ready!

Choose your path:
- **Just want to see it work?** → Use mock provider (already working)
- **Want real detection?** → Follow Option B above (~15 min setup)

**Current Server Status:**
- Running on: http://localhost:8080
- Detection Page: http://localhost:8080/detection
- Alternative Page: http://localhost:8080/deepfake-detect
- API Status: http://localhost:8080/api/deepfake/status

---

**Questions?** Check the full documentation or the troubleshooting sections!
