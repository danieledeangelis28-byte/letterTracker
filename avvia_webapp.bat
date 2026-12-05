@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title Watchlist Tracker - Webapp Locale
cd /d "%~dp0"

where python >nul 2>&1
if %errorlevel%==0 (
    set "PY_CMD=python"
) else (
    where py >nul 2>&1
    if %errorlevel%==0 (
        set "PY_CMD=py"
    ) else (
        echo [ERRORE] Python non trovato nel sistema.
        pause
        exit /b 1
    )
)

%PY_CMD% src\server.py --open
pause