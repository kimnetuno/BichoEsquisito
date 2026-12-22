@echo off
cd /d "%~dp0"
start "Bicho Esquisito - servidor" cmd /k "node servidor.js"
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8000/"
