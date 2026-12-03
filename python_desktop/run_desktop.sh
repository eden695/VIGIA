#!/usr/bin/env bash
echo "========================================================"
echo "      Lancement de l'application Bureau VIGIA"
echo "========================================================"

if ! command -v python3 &> /dev/null
then
    echo "[ERREUR] Python 3 n'est pas installé."
    echo "Installez Python 3 pour exécuter VIGIA Bureau."
    exit 1
fi

python3 vigia_desktop.py
