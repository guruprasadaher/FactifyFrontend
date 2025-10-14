# Factify/Satyanetra Folder Structure Cleanup Script
# Run this from the project root: D:\Factify_Frontend

Write-Host "🧹 Starting Factify Folder Structure Cleanup..." -ForegroundColor Cyan

# Step 1: Create new organized folders
Write-Host "`n📁 Creating organized folder structure..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path ".\docs" | Out-Null
New-Item -ItemType Directory -Force -Path ".\docs\setup" | Out-Null
New-Item -ItemType Directory -Force -Path ".\scripts" | Out-Null
Write-Host "✅ Created: docs/, docs/setup/, scripts/" -ForegroundColor Green

# Step 2: Move documentation files
Write-Host "`n📄 Moving documentation files..." -ForegroundColor Yellow
$docFiles = @(
    "README_*.md",
    "*_GUIDE.md",
    "*_SETUP.md",
    "CHECKLIST.md",
    "*_STATUS.md",
    "FIXES_APPLIED.md",
    "INTEGRATION_*.md",
    "START_HERE.md",
    "AGENTS.md"
)

foreach ($pattern in $docFiles) {
    Get-ChildItem -Path "." -Filter $pattern -File | ForEach-Object {
        if ($_.Name -ne "README.md") {  # Keep main README.md in root
            Move-Item -Path $_.FullName -Destination ".\docs\" -Force
            Write-Host "  Moved: $($_.Name)" -ForegroundColor Gray
        }
    }
}

# Move .txt setup files
Get-ChildItem -Path "." -Filter "*.txt" -File | Where-Object { $_.Name -notlike "*.txt" -or $_.Name -like "*ENV*" -or $_.Name -like "*SETUP*" } | ForEach-Object {
    Move-Item -Path $_.FullName -Destination ".\docs\setup\" -Force
    Write-Host "  Moved: $($_.Name)" -ForegroundColor Gray
}
Write-Host "✅ Documentation organized" -ForegroundColor Green

# Step 3: Move scripts
Write-Host "`n🔧 Moving scripts..." -ForegroundColor Yellow
$scriptFiles = @(
    "setup-*.js",
    "test-*.js",
    "*.bat",
    "*.sh"
)

foreach ($pattern in $scriptFiles) {
    Get-ChildItem -Path "." -Filter $pattern -File | ForEach-Object {
        Move-Item -Path $_.FullName -Destination ".\scripts\" -Force
        Write-Host "  Moved: $($_.Name)" -ForegroundColor Gray
    }
}
Write-Host "✅ Scripts organized" -ForegroundColor Green

# Step 4: Create backup of duplicate folders
Write-Host "`n💾 Creating backup of duplicate folders..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path ".\OLD_BACKUP" | Out-Null

$foldersToBackup = @(
    "satyanetra_frontend",
    "satyanetra_backend",
    "flask_backend",
    "simple_frontend",
    "factify_complete"
)

foreach ($folder in $foldersToBackup) {
    if (Test-Path ".\$folder") {
        Copy-Item -Path ".\$folder" -Destination ".\OLD_BACKUP\" -Recurse -Force
        Write-Host "  Backed up: $folder" -ForegroundColor Gray
    }
}
Write-Host "✅ Backup created in OLD_BACKUP/" -ForegroundColor Green

# Step 5: Prompt before deletion
Write-Host "`n⚠️  READY TO DELETE DUPLICATE FOLDERS" -ForegroundColor Red
Write-Host "The following folders will be DELETED:" -ForegroundColor Yellow
foreach ($folder in $foldersToBackup) {
    if (Test-Path ".\$folder") {
        Write-Host "  - $folder" -ForegroundColor Gray
    }
}
Write-Host "`nBackup is saved in: OLD_BACKUP/" -ForegroundColor Cyan

$confirm = Read-Host "`nType 'YES' to delete these folders (or anything else to skip)"

if ($confirm -eq "YES") {
    Write-Host "`n🗑️  Deleting duplicate folders..." -ForegroundColor Yellow
    foreach ($folder in $foldersToBackup) {
        if (Test-Path ".\$folder") {
            Remove-Item -Path ".\$folder" -Recurse -Force
            Write-Host "  Deleted: $folder" -ForegroundColor Gray
        }
    }
    Write-Host "✅ Duplicate folders removed" -ForegroundColor Green
} else {
    Write-Host "⏭️  Skipped deletion (folders preserved)" -ForegroundColor Yellow
}

# Step 6: Create updated README
Write-Host "`n📝 Creating updated README..." -ForegroundColor Yellow
$readmeContent = @"
# Factify - AI-Powered Deepfake Detection Platform

> Formerly known as Satyanetra

## 📂 Project Structure

\`\`\`
Factify_Frontend/
├── docs/              # All documentation and guides
├── frontend/          # React + TypeScript frontend (main app)
├── backend/           # Express + TypeScript backend with MesoNet
├── shared/            # Shared TypeScript types
├── scripts/           # Setup and utility scripts
└── OLD_BACKUP/        # Backup of previous duplicate folders
\`\`\`

## 🚀 Quick Start

\`\`\`powershell
# Install dependencies
npm run install:all

# Start development servers
npm run dev
\`\`\`

Frontend: http://localhost:3000
Backend: http://localhost:8080

## 📚 Documentation

- [Setup Guide](./docs/SETUP.md)
- [MesoNet Configuration](./docs/MESONET_SETUP.md)
- [Google OAuth Setup](./docs/GOOGLE_OAUTH_SETUP.md)
- [API Documentation](./docs/API_GUIDE.md)

## 🛠️ Tech Stack

**Frontend**: React 18, TypeScript, Vite, TailwindCSS, Radix UI
**Backend**: Express, TypeScript, MongoDB, Python (MesoNet)
**AI/ML**: MesoNet deepfake detection model

## 📦 Main Features

- ✅ Deepfake image/video detection
- ✅ URL and YouTube analysis
- ✅ User authentication (Google OAuth + OTP)
- ✅ Activity logging and analytics
- ✅ Blog/news verification
- ✅ Cloud storage integration (Cloudinary)

## 🔧 Development

See [SETUP.md](./docs/SETUP.md) for detailed setup instructions.

## 📄 License

MIT
"@

Set-Content -Path ".\README.md" -Value $readmeContent -Force
Write-Host "✅ README.md updated" -ForegroundColor Green

# Final summary
Write-Host "`n✨ CLEANUP COMPLETE! ✨" -ForegroundColor Cyan
Write-Host "`nYour project structure is now:" -ForegroundColor White
Write-Host "  📁 docs/       - All documentation" -ForegroundColor Gray
Write-Host "  📁 frontend/   - Single React app" -ForegroundColor Gray
Write-Host "  📁 backend/    - Single Express backend" -ForegroundColor Gray
Write-Host "  📁 shared/     - Shared types" -ForegroundColor Gray
Write-Host "  📁 scripts/    - Utility scripts" -ForegroundColor Gray
if (Test-Path ".\OLD_BACKUP") {
    Write-Host "  📁 OLD_BACKUP/ - Safety backup" -ForegroundColor Gray
}

Write-Host "`n💡 Next Steps:" -ForegroundColor Yellow
Write-Host "1. Review the new structure" -ForegroundColor White
Write-Host "2. Update any hardcoded paths in your code" -ForegroundColor White
Write-Host "3. Test: npm run dev" -ForegroundColor White
Write-Host "4. If everything works, you can delete OLD_BACKUP/" -ForegroundColor White

Write-Host "`n🎉 Happy coding!" -ForegroundColor Green
