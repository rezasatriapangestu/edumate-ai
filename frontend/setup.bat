@echo off
echo ========================================
echo   EduMate AI - Frontend Setup Script
echo ========================================
echo.

echo [*] Installing dependencies...
call npm install
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [*] Checking environment file...
if exist .env.local (
    echo [OK] .env.local file already exists
) else (
    echo [*] Creating .env.local from template...
    copy .env.example .env.local
    echo [OK] Environment file created
)

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo To run the development server:
echo   npm run dev
echo.
echo Frontend will be available at:
echo   http://localhost:3000
echo.
pause
