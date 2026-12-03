#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
=============================================================================
VIGIA PRO - Application de Bureau (Surveillance & Caisse en Temps Réel)
Version Bureau Native Ultra-Moderne (Rendu 100% identique au site Web)
=============================================================================
Supporte :
1. PyWebView (Fenêtre de bureau native Windows WebView2, Mac WebKit, Linux WebKitGTK)
2. Mode Fenêtre Bureau Isolée (Edge / Chrome App Mode sans barre d'adresse ni onglets)
3. Serveur local intégré avec base de données JSON persistante
"""

import sys
import os
import json
import time
import socket
import threading
import webbrowser
import subprocess
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PORT = 8990
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vigia_local_db.json")
APP_HTML = os.path.join(os.path.dirname(os.path.abspath(__file__)), "vigia_desktop_ui.html")

# Vérifier si un port est libre
def get_free_port(start_port=8990):
    for p in range(start_port, start_port + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(('localhost', p)) != 0:
                return p
    return start_port

PORT = get_free_port(8990)

class VigiaDesktopServer(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/" or path == "/index.html":
            if os.path.exists(APP_HTML):
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                with open(APP_HTML, "rb") as f:
                    self.wfile.write(f.read())
                return

        elif path == "/api/data":
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            data = self._read_db()
            self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))
            return

        super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get('content-length', 0))
        body = self.rfile.read(length).decode('utf-8')
        payload = {}
        try:
            payload = json.loads(body) if body else {}
        except Exception:
            pass

        if path == "/api/sync":
            self._save_db(payload)
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(b'{"status":"saved"}')
            return

        self.send_response(400)
        self.end_headers()
        self.wfile.write(b'{"error":"invalid_endpoint"}')

    def _read_db(self):
        if os.path.exists(DB_FILE):
            try:
                with open(DB_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {}

    def _save_db(self, data):
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print("Erreur sauvegarde DB:", e)

def start_server():
    server = ThreadingHTTPServer(('localhost', PORT), VigiaDesktopServer)
    server.serve_forever()

def launch_native_window(url):
    """Lance une véritable fenêtre de bureau native (sans barre d'adresse ni onglets)"""
    # 1. Option PyWebView si disponible
    try:
        import webview
        webview.create_window(
            title="VIGIA PRO - Surveillance & Caisse (Bureau)",
            url=url,
            width=1320,
            height=860,
            min_size=(1024, 680),
            background_color='#020617'
        )
        webview.start()
        return True
    except ImportError:
        pass
    except Exception as e:
        print("Erreur lancement pywebview:", e)

    # 2. Option Windows Edge / Chrome App Mode (Fenêtre Bureau pure)
    if sys.platform == "win32":
        edge_paths = [
            os.path.expandvars(r"%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%LocalAppData%\Microsoft\Edge\Application\msedge.exe"),
            os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(r"%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"),
        ]
        for p in edge_paths:
            if os.path.exists(p):
                try:
                    subprocess.Popen([p, f"--app={url}", "--window-size=1320,860", "--window-position=50,50"])
                    return True
                except Exception:
                    continue

    # 3. Option macOS Chrome / Safari App Mode
    elif sys.platform == "darwin":
        chrome_mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        if os.path.exists(chrome_mac):
            try:
                subprocess.Popen([chrome_mac, f"--app={url}", "--window-size=1320,860"])
                return True
            except Exception:
                pass

    # 4. Option Linux Chrome / Chromium App Mode
    elif sys.platform.startswith("linux"):
        for cmd in ["google-chrome", "chromium-browser", "chromium"]:
            try:
                subprocess.Popen([cmd, f"--app={url}", "--window-size=1320,860"])
                return True
            except Exception:
                continue

    # Fallback standard
    webbrowser.open(url)
    return True

def main():
    print("==================================================================")
    print("      🛡️ DÉMARRAGE DE L'APPLICATION BUREAU VIGIA PRO")
    print(f"      Interface moderne identique au web sur port local : {PORT}")
    print("==================================================================")

    # Démarrer le serveur HTTP local en tâche de fond
    server_thread = threading.Thread(target=start_server, daemon=True)
    server_thread.start()

    time.sleep(0.5)
    app_url = f"http://localhost:{PORT}/"
    launch_native_window(app_url)

    # Garder le thread principal actif si mode app autonome
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("Arrêt de VIGIA Bureau.")

if __name__ == "__main__":
    main()
