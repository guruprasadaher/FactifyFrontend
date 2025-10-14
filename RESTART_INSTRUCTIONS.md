# 🔄 Server Restart Instructions

## ⚠️ IMPORTANT: Manual Restart Needed

I've configured everything, but the server needs a **manual restart** to load the new .env settings.

---

## ✅ What I've Already Done:

1. ✅ Updated your `.env` file with:
   - `DEEPFAKE_PROVIDER=mesonet`
   - `DEEPFAKE_DETECTION_ENABLED=true`
   - All MESONET_* configuration

2. ✅ Verified configuration is in .env file

3. ✅ All Python dependencies installed

4. ✅ MesoNet cloned with weights files

---

## 🔧 YOU NEED TO DO THIS NOW:

### Step 1: Stop the Current Server

In your terminal where the server is running:
- Press **Ctrl+C**
- Wait for it to stop completely

### Step 2: Start Fresh

```bash
npm run dev
```

### Step 3: Verify It Loaded

You should see in the terminal:
```
🔍 Deepfake detection service initialized: mesonet
```

If you see `initialized: local`, the .env didn't load correctly.

### Step 4: Test the Status

Visit: **http://localhost:8080/api/deepfake/status**

Should show:
```json
{
  "status": "enabled",
  "provider": "mesonet"
}
```

### Step 5: Test Detection!

Visit: **http://localhost:8080/detection**
- Upload your deepfake video
- Click Analyze
- Get real AI results!

---

## 🔍 Troubleshooting

###  If It Still Shows "local" Provider:

**Check .env file location:**
```bash
# Make sure it's in the project root
D:\Factify_Frontend\.env
```

**Check .env contents:**
Open `.env` file and verify these lines exist:
```env
DEEPFAKE_DETECTION_ENABLED=true
DEEPFAKE_PROVIDER=mesonet
MESONET_PYTHON=python
MESONET_REPO_DIR=D:/MesoNet
MESONET_WEIGHTS=D:/MesoNet/weights/Meso4_DF.h5
```

**No spaces around `=` sign!**
```env
✅ DEEPFAKE_PROVIDER=mesonet
❌ DEEPFAKE_PROVIDER = mesonet
```

**Restart again:**
- Stop server (Ctrl+C)
- Close and reopen terminal
- `npm run dev`

---

## 📋 Quick Verification Commands

```bash
# Check if .env file exists
Test-Path .env

# Check provider setting in .env
Get-Content .env | Select-String "DEEPFAKE_PROVIDER"

# Check enabled setting in .env
Get-Content .env | Select-String "DEEPFAKE_DETECTION_ENABLED"

# Start server
npm run dev

# Check status (in browser or new terminal)
curl http://localhost:8080/api/deepfake/status
```

---

## 🎯 Expected Output After Restart

**Terminal should show:**
```
> dev
> concurrently "npm run dev:frontend" "npm run dev:backend"

🔍 Deepfake detection service initialized: mesonet
✅ MongoDB connected
✅ Backend server running on port 8080
✅ Frontend server running
```

**Status API should show:**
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

---

## ✅ Summary

**Everything is configured correctly!**

Just need one manual restart to apply the changes:
1. **Ctrl+C** to stop server
2. **npm run dev** to start again  
3. **Test at http://localhost:8080/detection**

**That's it! Then everything will work!** 🚀

---

**If you're still having issues after this, let me know and I'll help debug further!**
