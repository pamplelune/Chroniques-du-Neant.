@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Node.js 20 ou plus recent est necessaire sur le PC serveur.
 pause
 exit /b 1
)
node private-start.js --remote
pause
