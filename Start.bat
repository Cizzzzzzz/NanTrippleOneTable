@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24.13 or later is required.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\esbuild.cmd" (
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
rem Sample installation is opt-in via npm run samples.
call npm start
if errorlevel 1 pause
