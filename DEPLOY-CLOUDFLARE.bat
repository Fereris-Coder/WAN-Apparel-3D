@echo off
title Deploy WAN Apparel 3D to Cloudflare Workers
cd /d "%~dp0"
set "PATH=E:\Programa\Node;%PATH%"
set "WRANGLER=C:\Users\renat\AppData\Local\npm-cache\_npx\32026684e21afda6\node_modules\wrangler\bin\wrangler.js"
echo 1. Iniciando sesion en Cloudflare (se abrira el navegador)...
node "%WRANGLER%" login
echo 2. Creando base de datos D1 wan-apparel-3d-db...
node "%WRANGLER%" d1 create wan-apparel-3d-db
echo.
echo Copia el database_id de arriba en wrangler.jsonc y luego ejecuta:
echo   node "%WRANGLER%" d1 execute wan-apparel-3d-db --remote --file=worker/schema.sql
echo   node "%WRANGLER%" deploy
pause
