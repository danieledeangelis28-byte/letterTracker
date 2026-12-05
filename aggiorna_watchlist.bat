@echo off
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
title Aggiornamento Watchlist Letterboxd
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

echo [1/2] Controllo librerie Python...
%PY_CMD% -m pip install -r requirements.txt --quiet
if %errorlevel% neq 0 (
    echo [ERRORE] Installazione librerie fallita.
    pause
    exit /b 1
)

echo [2/2] Scaricamento watchlist e durate da Letterboxd...
echo.
%PY_CMD% src\main.py

echo.
echo Operazione terminata. Ricarica la pagina del browser (F5) per vedere i nuovi dati.
pause