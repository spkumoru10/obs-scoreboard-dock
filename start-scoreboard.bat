@echo off
chcp 65001 >nul
title OBS Tournament Manager Dock Server
cd /d "%~dp0"
echo Starting OBS Tournament Manager Dock Server...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1" -Port 8765
pause
