# 🚀 MesoNet Setup Progress

## ✅ Step 1: Python Dependencies (IN PROGRESS)

Installing TensorFlow, OpenCV, NumPy, and Pillow...

**Status:** Running `pip install -r requirements.txt`

This may take 5-10 minutes as TensorFlow is a large package (~500MB).

---

## 📋 Next Steps After Installation

### Step 2: Clone MesoNet Repository

Once pip installation completes, run:

```bash
cd D:\
git clone https://github.com/DariusAf/MesoNet.git
```

This will create `D:\MesoNet` directory.

### Step 3: Download Pre-trained Weights

You need a `.h5` weights file. Options:

**Option A: Search Online**
- Google: "MesoNet pretrained weights download"
- GitHub: Check MesoNet releases
- Research papers or Kaggle datasets

**Option B: Common Sources**
- https://github.com/DariusAf/MesoNet/releases
- Academic paper supplementary materials
- Deepfake detection datasets (Kaggle, etc.)

Look for files like:
- `Meso4_DF.h5`
- `Meso4.h5`
- `MesoInception4.h5`

Download and save to: `D:\MesoNet\weights\` (create the folder if needed)

### Step 4: Configure .env File

Add these lines to your `.env` file:

```env
# Enable MesoNet
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_PROVIDER=mesonet

# Python Configuration
MESONET_PYTHON=python

# MesoNet Paths (ADJUST IF YOU CHOSE DIFFERENT LOCATION)
MESONET_REPO_DIR=D:/MesoNet
MESONET_WEIGHTS=D:/MesoNet/weights/Meso4.h5

# Tuning Parameters
MESONET_FRAMES=16
MESONET_THRESHOLD=0.5

# Optional Debug
# DEBUG_MESONET=1
```

**IMPORTANT:** 
- Use forward slashes `/` even on Windows
- Adjust paths if you cloned to a different location
- Make sure the weights file path matches your actual file

### Step 5: Restart Server

```bash
npm run dev
```

### Step 6: Verify Setup

Visit: http://localhost:8080/api/deepfake/status

Should show:
```json
{
  "provider": "mesonet",
  "status": "enabled",
  "readiness": {
    "mesonet": {
      "pythonAvailable": true,
      "repoExists": true,
      "weightsExists": true
    }
  }
}
```

### Step 7: Test Detection

1. Go to: http://localhost:8080/detection
2. Upload your deepfake video
3. Wait for analysis (may take 10-60 seconds depending on video length)
4. Check results!

---

## 🔍 Checking Installation Progress

To see if pip is done, check the terminal where it's running.

You should see messages like:
```
Collecting tensorflow>=2.13.0
Downloading tensorflow-2.x.x-cp313-cp313-win_amd64.whl
Installing collected packages: ...
Successfully installed tensorflow-2.x.x opencv-python-x.x.x ...
```

---

## ⚠️ Troubleshooting

### If pip fails with TensorFlow error:

Try installing individually:
```bash
pip install opencv-python numpy Pillow
pip install tensorflow
```

Or use CPU-only version:
```bash
pip install tensorflow-cpu
```

### If git clone fails:

- Make sure Git is installed: `git --version`
- Try HTTPS instead: `git clone https://github.com/DariusAf/MesoNet.git`
- Or download ZIP from GitHub and extract

### Can't find weights file:

You can continue setup and use the mock provider while you search for weights.
Set `DEEPFAKE_PROVIDER=local` temporarily.

---

## 📊 Current Status

- [x] Python 3.13.5 detected
- [x] pip available
- [ ] Python dependencies installing... (in progress)
- [ ] MesoNet repository cloned
- [ ] Weights file downloaded
- [ ] .env configured
- [ ] Server restarted
- [ ] Setup verified

---

**I'll let you know when pip installation completes!**
