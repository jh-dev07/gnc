@echo off
cd /d "%~dp0"
if exist data\running.lock echo stop>data\stop.request
