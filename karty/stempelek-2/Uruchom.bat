@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Najpierw zainstaluj Node.js ze strony https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm install || (pause & exit /b 1)
call npm run lokalnie
pause
