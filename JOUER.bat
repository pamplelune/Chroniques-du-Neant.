@echo off
setlocal
cd /d "%~dp0"
title Les Chroniques du Neant - V0.66
cls
echo ============================================================
echo                  LES CHRONIQUES DU NEANT
echo ============================================================
echo.
echo  [1] Jouer avec un ami (Internet / Wi-Fi differents)
echo      Ouvrir un lien ou preparer le serveur commun.
echo  [2] Jouer seul hors ligne (sans serveur)
echo  [3] Jouer seul avec comptes (serveur local)
echo  [4] Options avancees (meme Wi-Fi / reseau prive)
echo.
choice /C 1234 /N /M "Votre choix : "
if errorlevel 4 goto avance
if errorlevel 3 goto local
if errorlevel 2 goto solo
if errorlevel 1 goto internet
exit /b
:internet
call "%~dp0REJOINDRE.bat"
exit /b
:solo
call "%~dp0SOLO.bat"
exit /b
:avance
call "%~dp0MENU_AVANCE.bat"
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
