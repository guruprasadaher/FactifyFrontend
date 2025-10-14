# 🔧 Quick Fix: Enable Deepfake Detection

## ❌ Current Problem

Your detection service is **DISABLED** and using the **local/mock** provider.

**Status check shows:**
```json
{
  "status": "disabled",
  "provider": "local"
}
```

This means:
- ❌ Detection won't work properly
- ❌ Results will be random/simulated
- ❌ MesoNet is not being used

---

## ✅ Quick Fix (2 Options)

### Option 1: Enable Mock Detection (Fastest - 30 seconds)

**Use this to test the UI immediately without setting up MesoNet**

1. **Edit your `.env` file** (in the project root)

2. **Add or update this line:**
   ```env
   DEEPFAKE_DETECTION_ENABLED=true
   ```

3. **Save the file**

4. **Restart the server:**
   - Stop current server (Ctrl+C in terminal)
   - Run: `npm run dev`

5. **Test it:**
   - Visit: http://localhost:8080/detection
   - Upload an image/video
   - Should show simulated results

**Note:** This uses mock/random results, not real AI detection.

---

### Option 2: Enable Real MesoNet Detection (Setup Required - 15 min)

**Use this for real AI-powered deepfake detection**

#### Step 1: Enable Detection

Edit `.env` and add/update:
```env
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_PROVIDER=mesonet
```

#### Step 2: Install Python Dependencies

```bash
pip install -r requirements.txt
```

This installs:
- TensorFlow
- OpenCV
- NumPy
- Pillow

**Wait time:** 5-10 minutes (TensorFlow is large)

#### Step 3: Get MesoNet Repository

```bash
git clone https://github.com/DariusAf/MesoNet.git
```

Note the path where you cloned it.

#### Step 4: Get Pre-trained Weights

You need a `.h5` weights file. Options:

**A. Search for weights:**
- Google: "MesoNet pretrained weights download"
- Look for: `Meso4.h5` or `MesoInception4.h5`
- GitHub releases or research papers

**B. If you have existing weights:**
- Any `.h5` file trained for MesoNet

Place it in the MesoNet directory.

#### Step 5: Configure Paths in `.env`

Add these to your `.env` file:

```env
# Enable MesoNet
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_PROVIDER=mesonet

# Python path
MESONET_PYTHON=python
# Or full path if needed: C:/Python311/python.exe

# MesoNet repository path (ADJUST THIS!)
MESONET_REPO_DIR=D:/Projects/MesoNet
# Use forward slashes, even on Windows

# Weights file path (ADJUST THIS!)
MESONET_WEIGHTS=D:/Projects/MesoNet/weights/Meso4.h5
# Use forward slashes, even on Windows

# Tuning (optional)
MESONET_FRAMES=16
MESONET_THRESHOLD=0.5
```

**IMPORTANT:** Replace the paths with YOUR actual paths!

#### Step 6: Restart Server

```bash
npm run dev
```

#### Step 7: Verify Setup

```bash
curl http://localhost:8080/api/deepfake/status
```

Or visit in browser: http://localhost:8080/api/deepfake/status

**Should see:**
```json
{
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

All three should be `true`.

---

## 🎯 Recommended Path

**For Quick Testing:**
→ Use **Option 1** (mock provider) - works immediately

**For Real Detection:**
→ Use **Option 2** (MesoNet) - requires setup but gives real results

---

## 🔍 Check Current Configuration

**Your `.env` file should have at MINIMUM:**

```env
# For mock detection (testing)
DEEPFAKE_DETECTION_ENABLED=true

# OR for real MesoNet detection
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_PROVIDER=mesonet
MESONET_PYTHON=python
MESONET_REPO_DIR=D:/path/to/MesoNet
MESONET_WEIGHTS=D:/path/to/weights.h5
```

---

## ⚠️ Common Issues

### Issue: Still shows "disabled"
**Solution:** 
- Check `.env` file has `DEEPFAKE_DETECTION_ENABLED=true`
- Make sure there are no typos
- Restart server after editing .env

### Issue: Provider is still "local" when I want MesoNet
**Solution:**
- Add `DEEPFAKE_PROVIDER=mesonet` to .env
- Configure all MESONET_* paths
- Restart server

### Issue: Python/TensorFlow errors
**Solution:**
- Run: `pip install -r requirements.txt`
- Make sure Python 3.8-3.12 is installed
- Check MESONET_PYTHON path

### Issue: "Repo not found" or "Weights not found"
**Solution:**
- Verify paths in .env are correct
- Use forward slashes `/` even on Windows
- Use absolute paths (full path from C:/ or D:/)

---

## 🧪 Testing

### Test Mock Provider
```bash
# 1. Edit .env:
DEEPFAKE_DETECTION_ENABLED=true

# 2. Restart server
npm run dev

# 3. Visit
http://localhost:8080/detection

# 4. Upload any image/video
# Should show random results
```

### Test MesoNet Provider
```bash
# 1. Complete Option 2 setup above
# 2. Check status
curl http://localhost:8080/api/deepfake/status

# 3. Should show:
# "provider": "mesonet"
# "status": "enabled"
# All readiness checks: true

# 4. Test at
http://localhost:8080/detection
```

---

## 📝 Quick Checklist

**For Mock Detection:**
- [ ] Edit `.env`
- [ ] Add `DEEPFAKE_DETECTION_ENABLED=true`
- [ ] Save file
- [ ] Restart server (`npm run dev`)
- [ ] Test at http://localhost:8080/detection

**For Real MesoNet:**
- [ ] Install Python dependencies
- [ ] Clone MesoNet repo
- [ ] Download weights file
- [ ] Configure all paths in `.env`
- [ ] Restart server
- [ ] Verify status shows all `true`
- [ ] Test detection

---

## 🆘 Still Not Working?

1. **Show me your `.env` configuration** (remove any sensitive keys)
2. **Check server console** for error messages
3. **Visit status page:** http://localhost:8080/api/deepfake/status
4. **Share the error** you're seeing

---

## 📚 More Help

- **ENV_SETUP.txt** - Copy-paste .env template
- **QUICK_START.md** - Full setup guide
- **MESONET_SETUP.md** - Detailed MesoNet documentation
- **CHECKLIST.md** - Step-by-step checklist

---

**Bottom line:** Your `.env` file needs `DEEPFAKE_DETECTION_ENABLED=true` at minimum!
