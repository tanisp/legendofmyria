@echo off
cd /d "%~dp0"
"runtime\node.exe" "lom-server\direct-windows.mjs" %*
if errorlevel 1 pause
