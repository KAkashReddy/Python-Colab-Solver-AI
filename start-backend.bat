@echo off
echo Starting Python Colab Solver AI Backend...
echo.
cd /d "%~dp0backend"

:: Check if .env exists
if not exist ".env" (
    echo ERROR: .env file not found!
    echo Please copy .env.example to .env and add your GEMINI_API_KEY
    echo.
    pause
    exit /b 1
)

echo Backend starting at http://localhost:8000
echo API docs at http://localhost:8000/docs
echo.
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
