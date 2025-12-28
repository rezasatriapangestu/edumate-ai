@echo off
REM EduMate AI - Easy Startup Script for Windows
echo ========================================
echo    EduMate AI - Starting Application
echo ========================================
echo.

REM Check if backend virtual environment exists
if not exist "backend\venv\" (
    echo [ERROR] Backend virtual environment not found!
    echo Please run setup first: cd backend ^&^& python -m venv venv ^&^& venv\Scripts\activate ^&^& pip install -r requirements.txt
    pause
    exit /b 1
)

REM Check if frontend node_modules exists
if not exist "frontend\node_modules\" (
    echo [ERROR] Frontend dependencies not found!
    echo Please run setup first: cd frontend ^&^& npm install
    pause
    exit /b 1
)

echo [1/3] Starting Backend...
start "EduMate Backend" cmd /k "cd backend && venv\Scripts\activate && python main.py"
timeout /t 3 /nobreak >nul

echo [2/3] Starting Frontend...
start "EduMate Frontend" cmd /k "cd frontend && npm run dev"
timeout /t 2 /nobreak >nul

echo.
echo ========================================
echo    EduMate AI Started Successfully!
echo ========================================
echo.
echo Backend running at: http://localhost:8000
echo Frontend running at: http://localhost:3000
echo API Docs at: http://localhost:8000/docs
echo.
echo Press any key to open the application in browser...
pause >nul

start http://localhost:3000

echo.
echo Application is running!
echo Close the terminal windows to stop the servers.
echo.
pause
