@echo off
echo ========================================
echo   EduMate AI - Backend Setup Script
echo ========================================
echo.

REM Check if venv exists
if exist venv (
    echo [OK] Virtual environment already exists
) else (
    echo [*] Creating virtual environment...
    python -m venv venv
    if errorlevel 1 (
        echo [ERROR] Failed to create virtual environment
        pause
        exit /b 1
    )
    echo [OK] Virtual environment created
)

echo.
echo [*] Activating virtual environment...
call venv\Scripts\activate.bat

echo.
echo [*] Installing dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [*] Checking environment file...
if exist .env (
    echo [OK] .env file already exists
) else (
    echo [*] Creating .env from template...
    copy .env.example .env
    echo [!] Please edit .env file and add your API keys
)

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo To run the backend server:
echo   python main.py
echo.
echo API will be available at:
echo   http://localhost:8000
echo   http://localhost:8000/docs (Swagger)
echo.
pause
