# ✅ MesoNet Setup Checklist

Use this checklist to track your setup progress.

## 📋 Pre-Setup (Already Done ✅)

- [x] Node.js installed
- [x] Project dependencies installed (`npm install`)
- [x] MongoDB connection configured
- [x] Google OAuth configured
- [x] All code fixes applied
- [x] Server can start with mock provider

---

## 🔧 MesoNet Setup Steps

### Option 1: Use Mock Provider (Already Working!)

- [ ] Start server: `npm run dev`
- [ ] Visit: http://localhost:8080/detection
- [ ] Upload test image/video
- [ ] Verify results display correctly
- [ ] **Done!** (Mock provider is ready to use)

---

### Option 2: Real MesoNet AI Detection

#### 1️⃣ Python Environment

- [ ] Python 3.8-3.12 installed
  ```bash
  python --version
  ```

- [ ] Install Python dependencies
  ```bash
  pip install -r requirements.txt
  ```

- [ ] Verify TensorFlow
  ```bash
  python -c "import tensorflow; print(tensorflow.__version__)"
  ```

- [ ] Verify OpenCV
  ```bash
  python -c "import cv2; print('OpenCV OK')"
  ```

#### 2️⃣ MesoNet Repository

- [ ] Clone MesoNet
  ```bash
  git clone https://github.com/DariusAf/MesoNet.git
  ```

- [ ] Note the directory path
  ```
  Path: _______________________________
  ```

- [ ] Verify repository structure
  - [ ] Contains `MesoNet.py` or similar
  - [ ] Has proper Python files

#### 3️⃣ Model Weights

- [ ] Download `.h5` weights file
  - Search: "MesoNet pretrained weights"
  - Or: Train your own model

- [ ] Place weights in MesoNet directory
  ```
  Weights path: _______________________________
  ```

- [ ] Verify file exists and is readable

#### 4️⃣ Configuration

- [ ] Create/edit `.env` file

- [ ] Set provider to MesoNet
  ```env
  DEEPFAKE_PROVIDER=mesonet
  DEEPFAKE_DETECTION_ENABLED=true
  ```

- [ ] Configure Python path
  ```env
  MESONET_PYTHON=python
  # Or full path if needed
  ```

- [ ] Configure MesoNet repository path
  ```env
  MESONET_REPO_DIR=D:/Projects/MesoNet
  # ADJUST TO YOUR ACTUAL PATH
  # Use forward slashes!
  ```

- [ ] Configure weights path
  ```env
  MESONET_WEIGHTS=D:/Projects/MesoNet/weights/Meso4.h5
  # ADJUST TO YOUR ACTUAL PATH
  # Use forward slashes!
  ```

- [ ] Set tuning parameters (optional)
  ```env
  MESONET_FRAMES=16
  MESONET_THRESHOLD=0.5
  ```

#### 5️⃣ Testing

- [ ] Start/restart server
  ```bash
  npm run dev
  ```

- [ ] Check service status
  ```
  Visit: http://localhost:8080/api/deepfake/status
  ```

- [ ] Verify readiness checks
  - [ ] `pythonAvailable: true`
  - [ ] `repoExists: true`
  - [ ] `weightsExists: true`

- [ ] Test with UI
  ```
  Visit: http://localhost:8080/detection
  ```

- [ ] Upload test image/video

- [ ] Verify results
  - [ ] Provider shows "mesonet"
  - [ ] Confidence percentages make sense
  - [ ] Analysis text is generated
  - [ ] Processing time is reasonable

#### 6️⃣ Production Ready

- [ ] Test with multiple images
- [ ] Test with videos
- [ ] Test with URLs
- [ ] Adjust threshold if needed
- [ ] Document your configuration
- [ ] **Done!** MesoNet is fully working

---

## 🎯 Current Configuration

Fill this out as you go:

```
Python Version: _______
TensorFlow Version: _______
MesoNet Repo: _______________________________
Weights File: _______________________________
Provider: [ ] local  [ ] mesonet
Status: [ ] Testing  [ ] Production Ready
```

---

## 📊 Performance Benchmarks

After setup, test and record:

```
Image Analysis (~256x256):
- Average time: _______ seconds
- Typical confidence range: _______%

Video Analysis (30 fps):
- 8 frames: _______ seconds
- 16 frames: _______ seconds
- 32 frames: _______ seconds
```

---

## 🐛 Troubleshooting

If you encounter issues, check:

- [ ] Python is in PATH
- [ ] All paths use forward slashes `/`
- [ ] Paths are absolute, not relative
- [ ] `.env` file is in project root
- [ ] Server was restarted after `.env` changes
- [ ] No typos in configuration
- [ ] File permissions are correct

---

## 📞 Getting Help

If stuck:

1. Check `MESONET_SETUP.md` - Comprehensive guide
2. Check `QUICK_START.md` - Simple instructions
3. Check `FIXES_APPLIED.md` - Technical details
4. Review `/api/deepfake/status` output
5. Check server logs for errors

---

## ✨ Success Criteria

You'll know it's working when:

✅ Server starts without errors
✅ Status endpoint shows all `true` for readiness
✅ UI shows "Powered by MesoNet"
✅ Results have realistic confidence (20-95%, not always 100%)
✅ Analysis text mentions specific details
✅ Processing time is reasonable (< 10s for images)

---

**Good luck! 🚀**
