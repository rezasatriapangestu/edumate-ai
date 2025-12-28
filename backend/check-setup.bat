@echo off
echo ========================================
echo   EduMate AI - Quick Backend Checker
echo ========================================
echo.

echo [*] Checking Python installation...
python --version >nul 2>&1
if errorlevel 1 (
    py --version >nul 2>&1
    if errorlevel 1 (
        echo [X] Python not found!
        echo.
        echo Please install Python 3.10+ from:
        echo https://www.python.org/downloads/
        echo.
        echo IMPORTANT: Check "Add Python to PATH" during installation
        pause
        exit /b 1
    ) else (
        echo [OK] Python found (using 'py' command)
        py --version
    )
) else (
    echo [OK] Python found
    python --version
)

echo.
echo [*] Checking Ollama installation...
ollama list >nul 2>&1
if errorlevel 1 (
    echo [X] Ollama not running or not installed
    echo.
    echo Please make sure Ollama is:
    echo 1. Installed from: https://ollama.ai
    echo 2. Running (check system tray)
    echo.
    pause
    exit /b 1
) else (
    echo [OK] Ollama is running
    echo.
    echo Available models:
    ollama list
)

echo.
echo [*] Checking if qwen2.5:1.5b is available...
ollama list | findstr /C:"qwen2.5" >nul 2>&1
if errorlevel 1 (
    echo [!] qwen2.5 model not found in Ollama
    echo.
    echo To pull the model, run:
    echo   ollama pull qwen2.5:1.5b
    echo.
) else (
    echo [OK] qwen2.5 model found!
)

echo.
echo ========================================
echo   Checklist Summary
echo ========================================
echo.
echo Next steps:
echo 1. Run setup.bat to install dependencies
echo 2. Edit .env file with your configuration
echo 3. Run: python main.py
echo.
pause
