@echo off
cd /d "%~dp0"
rem Se o app ja estiver rodando, so abre o navegador
curl -s -o nul http://localhost:5173 && (start "" http://localhost:5173 & exit /b)
if not exist node_modules (
  echo Instalando dependencias...
  call npm install
)
call npx vite --port 5173 --open
