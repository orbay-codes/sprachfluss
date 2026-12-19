@echo off
setlocal
cd /d "%~dp0"
set "runtime=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%runtime%" set "runtime=node.exe"
"%runtime%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24 LTS or later from https://nodejs.org/ and start again.
 pause
 exit /b 1
)
title Sprachfluss
echo Keep this window open while you study. Close it to stop the app.
"%runtime%" --no-warnings server.mjs --open
if errorlevel 1 pause
