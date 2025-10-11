@echo off
echo ========================================
echo Starting Yconic Backend + Frontend
echo ========================================
echo.

echo Starting FastAPI Backend on port 8000...
start "Julie Backend" cmd /k "cd packages\backend && python run.py"

echo Waiting 3 seconds for backend to start...
timeout /t 3 /nobreak > nul

echo Starting Next.js Frontend on port 3000...
start "Yconic Frontend" cmd /k "cd packages\frontend && npm run dev"

echo.
echo ========================================
echo Both servers are starting!
echo ========================================
echo Backend: http://127.0.0.1:8000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause > nul
