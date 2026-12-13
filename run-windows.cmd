@echo off
setlocal
cd /d "%~dp0"
echo Open http://127.0.0.1:3000/ in your browser.
where py >nul 2>&1
if errorlevel 1 (
    python server.py
) else (
    py -3 server.py
)
if errorlevel 1 pause
