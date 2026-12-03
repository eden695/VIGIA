@echo off
title VIGIA - Surveillance & Caisse Bureau
echo ========================================================
echo       Lancement de l'application Bureau VIGIA
echo ========================================================
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERREUR] Python n'est pas installe ou pas dans le PATH.
    echo Veuillez installer Python depuis https://www.python.org/
    pause
    exit /b
)

python vigia_desktop.py
pause
