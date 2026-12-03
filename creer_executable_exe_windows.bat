@echo off
chcp 65001 >nul
title Créateur d'exécutable VIGIA_Bureau.exe avec Logo Officiel
color 0a
cls
echo ==============================================================================
echo       🛠️ CRÉATION DE L'EXÉCUTABLE VIGIA_Bureau.exe AVEC LOGO OFFICIEL
echo ==============================================================================
echo.
echo Ce script va compiler vigia_desktop.py en un fichier VIGIA_Bureau.exe
echo avec l'icône officielle vigia_logo.ico intégrée directement dans l'exécutable !
echo.
echo 1. Installation des outils (PyInstaller et pywebview)...
pip install pyinstaller pywebview
echo.
echo 2. Compilation de l'exécutable VIGIA_Bureau.exe avec logo officiel...
cd vigia_python_desktop 2>nul || cd python_desktop 2>nul
pyinstaller --onefile --noconsole --name "VIGIA_Bureau" --icon="vigia_logo.ico" --add-data "vigia_desktop_ui.html;." --add-data "vigia_logo.ico;." --add-data "vigia_logo.png;." vigia_desktop.py
echo.
echo ==============================================================================
echo [SUCCÈS] Le fichier VIGIA_Bureau.exe a été créé dans le dossier 'dist' !
echo L'exécutable arbore fièrement le logo officiel VIGIA PRO.
echo Vous pouvez maintenant double-cliquer directement sur VIGIA_Bureau.exe.
echo ==============================================================================
pause
