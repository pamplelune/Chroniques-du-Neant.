@echo off
setlocal
cd /d "%~dp0"
title Les Chroniques du Neant - V0.66
 echo.
 echo [1] Heberger pour mes amis (reseau prive)
 echo [2] Rejoindre un ami (aucun serveur local)
 echo [3] Jouer en solo hors ligne
 echo [4] Demarrer le serveur local habituel (comptes)
 echo [5] Heberger a distance (reseau prive deja configure)
 echo [6] Jouer sur Internet sans VPN (guide hebergement HTTPS)
 choice /C 123456 /N /M "Choisissez 1 a 6 : "
 if errorlevel 6 goto internet
 if errorlevel 5 goto distance
 if errorlevel 4 goto local
 if errorlevel 3 goto solo
 if errorlevel 2 goto rejoindre
 if errorlevel 1 goto heberger
 exit /b
 :internet
 call "%~dp0REJOINDRE.bat"
 exit /b
 :distance
 call "%~dp0DISTANCE.bat"
 exit /b
 :heberger
 call "%~dp0HEBERGER.bat"
 exit /b
 :rejoindre
 call "%~dp0REJOINDRE.bat"
 exit /b
 :solo
 call "%~dp0SOLO.bat"
 exit /b
 :local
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
set "CHRONIQUES_FRESH_PORT=0"
if exist "OUVRIR_LE_JEU.url" del /q "OUVRIR_LE_JEU.url"
echo Demarrage V0.66 : verification du vrai serveur du jeu.
node server.js
if errorlevel 1 echo Le serveur a rencontre une erreur. Consultez le message ci-dessus.
pause
