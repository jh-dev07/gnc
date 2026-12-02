@echo off
cd /d "%~dp0"
"runtime\node\node.exe" scripts\snapshot.js restore %*
if errorlevel 1 (pause & exit /b 1)
