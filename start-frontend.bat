@echo off
echo Starting Python Colab Solver AI Frontend...
echo.
cd /d "%~dp0frontend"
echo Frontend starting at http://localhost:3000
echo.
npm run dev
pause
