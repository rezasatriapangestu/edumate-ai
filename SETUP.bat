@echo off
REM EduMate AI - First Time Setup Script
echo ========================================
echo    EduMate AI - First Time Setup
echo ========================================
echo.

echo [1/4] Setting up Backend...
cd backend

if not exist "venv\" (
    echo Creating virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate

echo Installing dependencies...
pip install -r requirements.txt

cd ..

echo.
echo [2/4] Setting up Frontend...
cd frontend

echo Installing Node.js dependencies...
call npm install

cd ..

echo.
echo [3/4] Creating .env files...

REM Backend .env
if not exist "backend\.env" (
    echo Creating backend .env file...
    (
        echo # EduMate AI Backend Configuration
        echo GEMINI_API_KEY=your_gemini_api_key_here
        echo OLLAMA_BASE_URL=http://localhost:11434
    ) > backend\.env
    echo ✅ Created backend\.env - Please update GEMINI_API_KEY
) else (
    echo ✅ backend\.env already exists
)

REM Frontend .env
if not exist "frontend\.env.local" (
    echo Creating frontend .env file...
    (
        echo # EduMate AI Frontend Configuration
        echo NEXT_PUBLIC_API_URL=http://localhost:8000
    ) > frontend\.env.local
    echo ✅ Created frontend\.env.local
) else (
    echo ✅ frontend\.env.local already exists
)

echo.
echo [4/4] Setup Complete!
echo.
echo ========================================
echo    Next Steps:
echo ========================================
echo.
echo 1. Update backend\.env with your Gemini API key
echo 2. Make sure Ollama is running (if using local models)
echo 3. Run START.bat to launch the application
echo.
echo ========================================
pause
