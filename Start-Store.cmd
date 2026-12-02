@echo off
cd /d "%~dp0"
"runtime\node\node.exe" scripts\launch.js
if errorlevel 1 (pause & exit /b 1)
