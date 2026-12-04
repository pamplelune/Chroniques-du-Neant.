@echo off
setlocal
cd /d "%~dp0"
title Les Chroniques du Neant - Serveur du jeu
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 20 ou plus recent est necessaire. Installez la version LTS depuis nodejs.org.
 pause
 exit /b 1
)
set "CHRONIQUES_DIRECT=1"
set "CHRONIQUES_OPEN_BROWSER=0"
set "NODE_ENV=development"
set "PORT=0"
set "CHRONIQUES_FRESH_PORT=1"
if exist "OUVRIR_LE_JEU.url" del /q "OUVRIR_LE_JEU.url"
echo Demarrage V0.64 : verification du vrai serveur du jeu.
node server.js
if errorlevel 1 echo Le serveur a rencontre une erreur. Consultez le message ci-dessus.
pause
