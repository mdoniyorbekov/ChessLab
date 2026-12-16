@echo off
setlocal
cd /d "%~dp0"
if exist "..\.venv\Scripts\python.exe" (
    set "LAB_PY=..\.venv\Scripts\python.exe"
) else (
    if not exist ".venv\Scripts\python.exe" py -3 -m venv .venv
    if errorlevel 1 exit /b 1
    set "LAB_PY=.venv\Scripts\python.exe"
)
"%LAB_PY%" -c "import chess, psycopg, flask, waitress" >nul 2>&1
if errorlevel 1 (
    "%LAB_PY%" -m pip install -r requirements.txt
    if errorlevel 1 exit /b 1
)
"%LAB_PY%" server\run_local.py %*
