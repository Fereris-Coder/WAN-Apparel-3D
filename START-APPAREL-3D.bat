@echo off
title WAN Apparel 3D Studio
cd /d "%~dp0"
set NODE_EXE=node
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe" (
    set "NODE_EXE=C:\Program Files\Adobe\Adobe Creative Cloud Experience\libs\node.exe"
  )
)
echo Iniciando WAN Apparel 3D Studio en http://localhost:4000 ...
start "" "http://localhost:4000"
"%NODE_EXE%" server\index.js
pause
