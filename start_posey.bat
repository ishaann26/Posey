@echo off
title POSEY - AI Sports Biomechanics Launcher
echo Starting POSEY FastAPI Backend on http://127.0.0.1:8000 ...
start "POSEY Backend" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"

echo Starting POSEY Frontend on http://localhost:5173 ...
start "POSEY Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo Both servers launched! Open http://localhost:5173 in your browser.
