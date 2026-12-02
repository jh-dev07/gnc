@echo off
cd /d "%~dp0"
"runtime\node\node.exe" scripts\build.js
if errorlevel 1 (pause & exit /b 1)
