@echo off
cd /d "%~dp0"
if not exist "node_modules\esbuild" (
  call npm ci --cache .npm-cache --no-audit --no-fund
  if errorlevel 1 exit /b 1
)
call npm start
if errorlevel 1 pause
