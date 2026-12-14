@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules\ws\package.json call npm ci --no-audit --no-fund
if errorlevel 1 goto fail
call npm start
:fail
pause
