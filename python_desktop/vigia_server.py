#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
VIGIA - Serveur Local & API REST (Python Standard Library)
Permet de relier les caisses mobiles, tablettes et PC sur le réseau local du magasin.
Ne requiert aucune installation externe (fonctionne avec Python 3 pur).
"""

import http.server
import socketserver
import json
import os
import time
from urllib.parse import urlparse, parse_qs

PORT = 8080
DB_FILE = "vigia_local_db.json"

class VigiaAPIHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # En-têtes CORS pour autoriser l'app web à communiquer avec le serveur Python
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

    def _read_db(self):
        if os.path.exists(DB_FILE):
            try:
                with open(DB_FILE, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
        return {
            "config": {"shop_name": "Boutique VIGIA", "link_code": "VIGIA-7482", "currency": "FCFA"},
            "workers": [],
            "events": [],
            "sales": []
        }

    def _save_db(self, data):
        try:
            with open(DB_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            print("Erreur écriture DB:", e)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/status":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            resp = {"status": "online", "system": "VIGIA Local Core", "timestamp": time.time()}
            self.wfile.write(json.dumps(resp).encode("utf-8"))
            return

        elif path == "/api/state":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            db = self._read_db()
            self.wfile.write(json.dumps(db).encode("utf-8"))
            return

        elif path == "/api/link_code":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            db = self._read_db()
            resp = {"link_code": db.get("config", {}).get("link_code", "VIGIA-7482")}
            self.wfile.write(json.dumps(resp).encode("utf-8"))
            return

        # Par défaut, servir les fichiers statiques ou 404
        self.send_response(404)
        self.end_headers()
        self.wfile.write(b'{"error": "Endpoint not found"}')

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get('content-length', 0))
        body = self.rfile.read(length).decode('utf-8')
        data = {}
        try:
            data = json.loads(body) if body else {}
        except Exception:
            pass

        db = self._read_db()

        if path == "/api/sale":
            # Nouvelle vente envoyée par une caissière
            sale_record = {
                "id": f"sale_{int(time.time()*1000)}",
                "timestamp": time.time(),
                "cashier": data.get("cashier", "Caissier"),
                "amount": data.get("amount", 0),
                "items": data.get("items", []),
                "method": data.get("method", "cash")
            }
            db["sales"].append(sale_record)
            
            # Ajouter événement au radar
            db["events"].append({
                "time": time.strftime("%H:%M:%S"),
                "cashier": sale_record["cashier"],
                "terminal": data.get("terminal", "Mobile POS"),
                "type": "VENTE",
                "desc": f"Encaissement de {sale_record['amount']} {db.get('config',{}).get('currency','FCFA')}",
                "severity": "normal"
            })
            self._save_db(db)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"success": True, "sale": sale_record}).encode("utf-8"))
            return

        elif path == "/api/alert":
            # Alerte de surveillance (suppression, anomalie)
            db["events"].append({
                "time": time.strftime("%H:%M:%S"),
                "cashier": data.get("cashier", "Inconnu"),
                "terminal": data.get("terminal", "Poste"),
                "type": data.get("type", "ALERTE"),
                "desc": data.get("description", "Alerte de sécurité"),
                "severity": data.get("severity", "alert")
            })
            self._save_db(db)

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(json.dumps({"success": True}).encode("utf-8"))
            return

        self.send_response(400)
        self.end_headers()
        self.wfile.write(b'{"error": "Invalid request"}')

def run_server():
    with socketserver.ThreadingTCPServer(("", PORT), VigiaAPIHandler) as httpd:
        print(f"==========================================================")
        print(f"  Serveur Local VIGIA démarré sur http://localhost:{PORT}")
        print(f"  Surveillance réseau actif pour terminaux & caisses")
        print(f"==========================================================")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nArrêt du serveur VIGIA.")

if __name__ == "__main__":
    run_server()
