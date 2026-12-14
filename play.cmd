@echo off
cd /d "%~dp0"
node scripts/play.mjs
if errorlevel 1 pause
