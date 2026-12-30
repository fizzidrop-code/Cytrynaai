@echo off
title Yuzu
if not exist "%~dp0app\server.ps1" (
  echo Najpierw rozpakuj caly folder z pliku ZIP, a potem uruchom Yuzu.bat.
  pause
  exit /b 1
)
start "" powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0app\server.ps1" -Shortcut
