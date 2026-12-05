@echo off
cd /d "%~dp0"
if not exist node_modules (
  echo Installing Kelp...
  call npm install
  if errorlevel 1 exit /b 1
)
if not exist dist\index.html (
  echo Building Kelp...
  call npm run build
  if errorlevel 1 exit /b 1
)
call npm run open
