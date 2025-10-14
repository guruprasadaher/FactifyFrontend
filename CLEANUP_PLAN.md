# Factify/Satyanetra Folder Structure Cleanup Plan

## Current Issues
- Multiple duplicate frontend folders: `frontend/`, `satyanetra_frontend/`, `simple_frontend/`, `factify_complete/frontend/`
- Multiple duplicate backend folders: `backend/`, `satyanetra_backend/`, `flask_backend/`, `factify_complete/backend/`
- Too many README/GUIDE files cluttering the root
- Inconsistent naming (Factify vs Satyanetra)

## Recommended Clean Structure

```
Factify_Frontend/
├── docs/                          # All documentation
│   ├── README.md                  # Main project readme
│   ├── SETUP.md                   # Setup guide
│   ├── MESONET_SETUP.md          # MesoNet configuration
│   ├── GOOGLE_OAUTH_SETUP.md     # OAuth setup
│   └── API_GUIDE.md              # API documentation
│
├── frontend/                      # SINGLE React frontend
│   ├── client/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   └── lib/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── backend/                       # SINGLE Node/Express backend
│   ├── server/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── models/
│   │   ├── config/
│   │   ├── python/               # MesoNet scripts
│   │   └── uploads/
│   ├── package.json
│   └── tsconfig.json
│
├── shared/                        # Shared TypeScript types
│   └── api.ts
│
├── scripts/                       # Setup and utility scripts
│   ├── setup-google-oauth.js
│   ├── setup-mesonet.js
│   ├── test-detection.js
│   └── test-env.js
│
├── .env.example                  # Environment template
├── package.json                  # Root package.json
├── tsconfig.json                 # Root TypeScript config
└── README.md                     # Points to docs/README.md
```

## Migration Steps

### 1. Consolidate Documentation (SAFE - no code changes)
Move all docs to `docs/` folder:
- README*.md → docs/
- *_GUIDE.md → docs/
- *_SETUP.md → docs/
- *.txt config files → docs/setup/

### 2. Remove Duplicate Folders (AFTER backing up)
Delete these obsolete folders:
- `satyanetra_frontend/` (old Flask-based frontend)
- `satyanetra_backend/` (old Flask backend)
- `flask_backend/` (duplicate Flask backend)
- `simple_frontend/` (test/demo frontend)
- `factify_complete/` (old complete copy)

### 3. Keep Active Code
KEEP these as your single source:
- `frontend/` - Your main React app with all features
- `backend/` - Your main Express backend with MesoNet integration
- `shared/` - Shared types

### 4. Move Scripts
Create `scripts/` folder and move:
- setup-google-oauth.js
- setup-mesonet.js
- test-detection.js
- test-env.js
- *.bat, *.sh start files

### 5. Update References
Update package.json scripts to reference new paths.

## Quick Migration Commands (PowerShell)

```powershell
# 1. Create new folders
New-Item -ItemType Directory -Force -Path ".\docs"
New-Item -ItemType Directory -Force -Path ".\docs\setup"
New-Item -ItemType Directory -Force -Path ".\scripts"

# 2. Move documentation
Move-Item -Path ".\README_*.md" -Destination ".\docs\"
Move-Item -Path ".\*_GUIDE.md" -Destination ".\docs\"
Move-Item -Path ".\*_SETUP.md" -Destination ".\docs\"
Move-Item -Path ".\*.txt" -Destination ".\docs\setup\"

# 3. Move scripts
Move-Item -Path ".\*.js" -Destination ".\scripts\"
Move-Item -Path ".\*.bat" -Destination ".\scripts\"
Move-Item -Path ".\*.sh" -Destination ".\scripts\"

# 4. BACKUP before deleting (IMPORTANT!)
# Create backup folder first
New-Item -ItemType Directory -Force -Path ".\OLD_BACKUP"
Copy-Item -Path ".\satyanetra_frontend" -Destination ".\OLD_BACKUP\" -Recurse
Copy-Item -Path ".\satyanetra_backend" -Destination ".\OLD_BACKUP\" -Recurse
Copy-Item -Path ".\flask_backend" -Destination ".\OLD_BACKUP\" -Recurse
Copy-Item -Path ".\simple_frontend" -Destination ".\OLD_BACKUP\" -Recurse
Copy-Item -Path ".\factify_complete" -Destination ".\OLD_BACKUP\" -Recurse

# 5. Delete duplicates (ONLY after backup confirmed)
Remove-Item -Path ".\satyanetra_frontend" -Recurse -Force
Remove-Item -Path ".\satyanetra_backend" -Recurse -Force
Remove-Item -Path ".\flask_backend" -Recurse -Force
Remove-Item -Path ".\simple_frontend" -Recurse -Force
Remove-Item -Path ".\factify_complete" -Recurse -Force
```

## After Cleanup - Your Clean Structure

```
Factify_Frontend/
├── docs/              # All documentation
├── frontend/          # React app (SINGLE)
├── backend/           # Express API (SINGLE)
├── shared/            # Shared types
├── scripts/           # Setup scripts
├── OLD_BACKUP/        # Safety backup
├── .env
├── package.json
└── README.md
```

## Benefits
✅ No duplicate code to maintain
✅ Clear separation of concerns
✅ Easier to understand for new developers
✅ Cleaner git history
✅ Faster builds (less to scan)
✅ Single source of truth

## Safe Rollback
If anything breaks, the `OLD_BACKUP/` folder has everything.
