# EduMate AI Backend - Quick Restart Script
# Use this to quickly restart the backend with new changes

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Restarting EduMate AI Backend" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Find and kill existing backend process
Write-Host "[1/2] Stopping existing backend..." -ForegroundColor Yellow
$processes = Get-Process python -ErrorAction SilentlyContinue | Where-Object {$_.Path -like "*edumate-ai*"}
if ($processes) {
    $processes | Stop-Process -Force
    Write-Host "✅ Stopped old backend process" -ForegroundColor Green
} else {
    Write-Host "⚠️  No running backend found" -ForegroundColor Yellow
}

Start-Sleep -Seconds 2

# Start backend
Write-Host ""
Write-Host "[2/2] Starting backend with new changes..." -ForegroundColor Yellow
Set-Location backend
& .\venv\Scripts\python.exe main.py

Write-Host ""
Write-Host "✅ Backend restarted!" -ForegroundColor Green
