@echo off
cd /d "%~dp0"
if exist "runtime\node.exe" set "PATH=%CD%\runtime;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.13 or newer with built-in SQLite and reopen this launcher.
  pause
  exit /b 1
)
node lom-server\windows-launch.mjs --register
pause
