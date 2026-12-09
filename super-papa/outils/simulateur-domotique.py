#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Simulateur d'objets connectés pour les tests automatiques de la section
Domotique d'une appli Android.

Il tourne sur la machine qui héberge l'émulateur ; l'appli le joint à 10.0.2.2.
Bibliothèque standard uniquement, sauf `websockets` (télé Samsung en WSS) :
    pip install websockets

Lancement :  python3 simulateur-domotique.py
Il écrit « SIMULATEUR PRET » sur la sortie standard quand tout écoute.

Ports :
  8081 Hue (v1)  8082 Shelly gen2  8083 Shelly gen1  8084 Tasmota
  8085 Home Assistant  8086 ESPHome  38899/UDP WiZ  55443/TCP Yeelight
  8002 télé Samsung (WSS)  8090 journal de vérification (/journal /etat /raz)
"""

import copy
import signal
import json
import os
import shutil
import socket
import socketserver
import ssl
import subprocess
import sys
import tempfile
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs, unquote

HOTE = "0.0.0.0"
CLE_HUE = "cleTest123"
JETON_HA = "jetonTest"
JETON_TELE = "98765432"

# --------------------------------------------------------------------------
# État partagé + journal (protégés par un verrou)
# --------------------------------------------------------------------------
VERROU = threading.RLock()
JOURNAL = []   # liste de {"t":..., "appareil":..., "action":...}
ETAT = {}      # état courant de chaque appareil
PAIRAGE_HUE = {"essais": 0}  # le 1er POST /api échoue, les suivants réussissent


def etat_initial():
    """État de départ de tous les appareils simulés."""
    return {
        "hue": {
            "1": {"name": "Salon",
                  "state": {"on": False, "bri": 120, "reachable": True},
                  "type": "Extended color light"},
            "2": {"name": "Cuisine",
                  "state": {"on": False, "bri": 120, "reachable": True},
                  "type": "Extended color light"},
        },
        "shelly2": {"output": False, "apower": 0},
        "shelly1": {"ison": False},
        "tasmota": {"POWER": "OFF"},
        "homeassistant": {
            "light.salon": {"state": "off",
                            "attributes": {"friendly_name": "Lumière salon"}},
            "switch.ventilo": {"state": "on",
                               "attributes": {"friendly_name": "Ventilo"}},
            "cover.volet": {"state": "closed",
                            "attributes": {"friendly_name": "Volet"}},
            "sensor.temperature": {"state": "21.5",
                                   "attributes": {"friendly_name": "Température",
                                                  "unit_of_measurement": "°C"}},
            "climate.chauffage": {"state": "heat",
                                  "attributes": {"friendly_name": "Chauffage",
                                                 "temperature": 19,
                                                 "current_temperature": 20.5}},
        },
        "esphome": {},  # id -> "ON"/"OFF" (créé à la demande, OFF au départ)
        "wiz": {"state": False, "dimming": 50},
        "yeelight": {"power": "off", "bright": 100},
        "tele": {"touches": []},
    }


def remise_a_zero():
    """Remet tous les appareils, le journal et l'appairage Hue à zéro."""
    with VERROU:
        ETAT.clear()
        ETAT.update(etat_initial())
        JOURNAL.clear()
        PAIRAGE_HUE["essais"] = 0


def journaliser(appareil, action):
    """Ajoute une commande reçue au journal (horodatée)."""
    with VERROU:
        JOURNAL.append({
            "t": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "ts": round(time.time(), 3),
            "appareil": appareil,
            "action": action,
        })


def compact(obj):
    """Écrit un dict en style court : {on:true,bri:200}."""
    if isinstance(obj, dict):
        return "{" + ",".join("%s:%s" % (k, json.dumps(v, ensure_ascii=False))
                              for k, v in obj.items()) + "}"
    return json.dumps(obj, ensure_ascii=False)


# --------------------------------------------------------------------------
# Base commune des serveurs HTTP
# --------------------------------------------------------------------------
class BaseHTTP(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    appareil = "?"

    def log_message(self, *a):  # silence
        pass

    # --- utilitaires ---
    def corps(self):
        n = int(self.headers.get("Content-Length") or 0)
        brut = self.rfile.read(n) if n else b""
        return brut

    def corps_json(self):
        brut = self.corps()
        if not brut:
            return {}
        try:
            return json.loads(brut.decode("utf-8"))
        except Exception:
            return {}

    def repondre(self, code=200, donnees=None, brut=None, type_="application/json"):
        if brut is None:
            brut = json.dumps(donnees, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", type_ + "; charset=utf-8")
        self.send_header("Content-Length", str(len(brut)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(brut)

    def chemin(self):
        u = urlsplit(self.path)
        q = {k: v[-1] for k, v in parse_qs(u.query, keep_blank_values=True).items()}
        return u.path, q

    def introuvable(self):
        self.repondre(404, {"error": "not found"})

    # Chaque méthode HTTP est aiguillée vers do_methode(self) des sous-classes
    def _aiguiller(self):
        try:
            self.traiter()
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:  # ne jamais tuer le simulateur
            try:
                self.repondre(500, {"error": str(e)})
            except Exception:
                pass

    do_GET = do_POST = do_PUT = do_DELETE = do_HEAD = _aiguiller

    def traiter(self):
        self.introuvable()


def serveur_http(port, classe):
    """Crée un serveur HTTP lié au port (fils daemon par connexion)."""
    class Serveur(ThreadingHTTPServer):
        daemon_threads = True
        allow_reuse_address = True
        request_queue_size = 64
    return Serveur((HOTE, port), classe)


# --------------------------------------------------------------------------
# 1. Philips Hue (API v1) — port 8081
# --------------------------------------------------------------------------
class HueHandler(BaseHTTP):
    appareil = "hue"

    def traiter(self):
        chemin, _ = self.chemin()
        parts = [p for p in chemin.split("/") if p]
        corps = self.corps_json() if self.command in ("POST", "PUT") else None

        # Appairage : POST /api
        if self.command == "POST" and parts == ["api"]:
            with VERROU:
                PAIRAGE_HUE["essais"] += 1
                premier = PAIRAGE_HUE["essais"] == 1
            journaliser("hue", "POST api " + compact(corps))
            if premier:
                return self.repondre(200, [{"error": {
                    "type": 101, "address": "", "description": "link button not pressed"}}])
            return self.repondre(200, [{"success": {"username": CLE_HUE}}])

        if len(parts) >= 2 and parts[0] == "api":
            if parts[1] != CLE_HUE:
                return self.repondre(200, [{"error": {
                    "type": 1, "address": chemin, "description": "unauthorized user"}}])
            reste = parts[2:]
            with VERROU:
                lampes = ETAT["hue"]
                # GET /api/<cle>/lights
                if self.command == "GET" and reste == ["lights"]:
                    journaliser("hue", "GET lights")
                    return self.repondre(200, copy.deepcopy(lampes))
                # GET /api/<cle>/lights/<id>
                if self.command == "GET" and len(reste) == 2 and reste[0] == "lights":
                    journaliser("hue", "GET lights/%s" % reste[1])
                    if reste[1] in lampes:
                        return self.repondre(200, copy.deepcopy(lampes[reste[1]]))
                    return self.repondre(200, [{"error": {
                        "type": 3, "address": chemin, "description": "resource not available"}}])
                # PUT /api/<cle>/lights/<id>/state
                if (self.command == "PUT" and len(reste) == 3
                        and reste[0] == "lights" and reste[2] == "state"):
                    lid = reste[1]
                    journaliser("hue", "PUT lights/%s %s" % (lid, compact(corps)))
                    if lid not in lampes:
                        return self.repondre(200, [{"error": {
                            "type": 3, "address": chemin,
                            "description": "resource, /lights/%s, not available" % lid}}])
                    succes = []
                    for cle, val in (corps or {}).items():
                        lampes[lid]["state"][cle] = val
                        succes.append({"success": {"/lights/%s/state/%s" % (lid, cle): val}})
                    return self.repondre(200, succes or [{"success": {}}])
                # GET /api/<cle> ou /config : réponse minimale
                if self.command == "GET" and not reste:
                    journaliser("hue", "GET api")
                    return self.repondre(200, {"lights": copy.deepcopy(lampes), "config": {
                        "name": "Pont test", "bridgeid": "TEST"}})
        # GET /api/config (sans clé) : info publique du pont
        if self.command == "GET" and parts[:2] == ["api", "config"]:
            journaliser("hue", "GET api/config")
            return self.repondre(200, {"name": "Pont test", "apiversion": "1.50.0",
                                       "bridgeid": "TEST"})
        self.introuvable()


# --------------------------------------------------------------------------
# 2. Shelly 2e génération — port 8082
# --------------------------------------------------------------------------
def en_booleen(texte):
    return str(texte).strip().lower() in ("true", "1", "on", "yes")


class Shelly2Handler(BaseHTTP):
    appareil = "shelly2"

    def traiter(self):
        chemin, q = self.chemin()
        with VERROU:
            s = ETAT["shelly2"]
            if chemin == "/shelly":
                journaliser("shelly2", "GET shelly")
                return self.repondre(200, {"name": "Prise bureau",
                                           "id": "shellyplus1pm-test",
                                           "gen": 2, "app": "Plus1PM"})
            if chemin == "/rpc/Switch.GetStatus":
                journaliser("shelly2", "GET Switch.GetStatus id=%s" % q.get("id", "0"))
                return self.repondre(200, {"id": int(q.get("id", 0) or 0),
                                           "output": s["output"], "apower": s["apower"]})
            if chemin == "/rpc/Switch.Set":
                nouveau = en_booleen(q.get("on", "false"))
                journaliser("shelly2", "GET Switch.Set id=%s on=%s"
                            % (q.get("id", "0"), json.dumps(nouveau)))
                avant = s["output"]
                s["output"] = nouveau
                s["apower"] = 12.3 if nouveau else 0
                return self.repondre(200, {"was_on": avant})
        self.introuvable()


# --------------------------------------------------------------------------
# 3. Shelly 1re génération — port 8083
# --------------------------------------------------------------------------
class Shelly1Handler(BaseHTTP):
    appareil = "shelly1"

    def traiter(self):
        chemin, q = self.chemin()
        with VERROU:
            s = ETAT["shelly1"]
            if chemin == "/shelly":
                journaliser("shelly1", "GET shelly")
                # pas de champ « gen » : c'est ce qui distingue la 1re génération
                return self.repondre(200, {"type": "SHSW-1", "mac": "AABBCCDDEEFF",
                                           "auth": False, "fw": "1.14.0"})
            if chemin == "/relay/0":
                turn = q.get("turn")
                if turn is None:
                    journaliser("shelly1", "GET relay/0")
                else:
                    journaliser("shelly1", "GET relay/0?turn=%s" % turn)
                    t = turn.lower()
                    if t == "on":
                        s["ison"] = True
                    elif t == "off":
                        s["ison"] = False
                    elif t == "toggle":
                        s["ison"] = not s["ison"]
                return self.repondre(200, {"ison": s["ison"], "has_timer": False})
        self.introuvable()


# --------------------------------------------------------------------------
# 4. Tasmota — port 8084
# --------------------------------------------------------------------------
class TasmotaHandler(BaseHTTP):
    appareil = "tasmota"

    def traiter(self):
        chemin, q = self.chemin()
        if chemin != "/cm":
            return self.introuvable()
        cmnd = unquote(q.get("cmnd", "")).strip()
        mots = cmnd.split()
        with VERROU:
            s = ETAT["tasmota"]
            if mots and mots[0].lower() in ("power", "power1"):
                arg = mots[1].lower() if len(mots) > 1 else None
                journaliser("tasmota", "cm " + cmnd)
                if arg in ("on", "1", "true"):
                    s["POWER"] = "ON"
                elif arg in ("off", "0", "false"):
                    s["POWER"] = "OFF"
                elif arg in ("toggle", "2"):
                    s["POWER"] = "OFF" if s["POWER"] == "ON" else "ON"
                return self.repondre(200, {"POWER": s["POWER"]})
            if mots and mots[0].lower() == "status":
                journaliser("tasmota", "cm " + cmnd)
                return self.repondre(200, {"Status": {
                    "Module": 1, "DeviceName": "Lampe Tasmota",
                    "FriendlyName": ["Lampe Tasmota"], "Topic": "tasmota_test",
                    "Power": 1 if s["POWER"] == "ON" else 0}})
        journaliser("tasmota", "cm " + cmnd)
        self.repondre(200, {"Command": "Unknown"})


# --------------------------------------------------------------------------
# 5. Home Assistant — port 8085
# --------------------------------------------------------------------------
def objet_entite(eid, e):
    """Représentation JSON d'une entité Home Assistant."""
    horo = time.strftime("%Y-%m-%dT%H:%M:%S+00:00", time.gmtime())
    return {"entity_id": eid, "state": e["state"],
            "attributes": copy.deepcopy(e["attributes"]),
            "last_changed": e.get("last_changed", horo), "last_updated": horo,
            "context": {"id": "test", "parent_id": None, "user_id": None}}


class HAHandler(BaseHTTP):
    appareil = "homeassistant"

    def traiter(self):
        chemin, _ = self.chemin()
        auth = self.headers.get("Authorization", "")
        if auth != "Bearer " + JETON_HA:
            journaliser("homeassistant", "%s %s -> 401" % (self.command, chemin))
            return self.repondre(401, {"message": "401: Unauthorized"})
        corps = self.corps_json() if self.command == "POST" else None
        with VERROU:
            ents = ETAT["homeassistant"]
            if self.command == "GET" and chemin in ("/api/", "/api"):
                journaliser("homeassistant", "GET api")
                return self.repondre(200, {"message": "API running."})
            if self.command == "GET" and chemin == "/api/states":
                journaliser("homeassistant", "GET states")
                return self.repondre(200, [objet_entite(k, v) for k, v in ents.items()])
            if self.command == "GET" and chemin.startswith("/api/states/"):
                eid = chemin[len("/api/states/"):]
                journaliser("homeassistant", "GET states/" + eid)
                if eid in ents:
                    return self.repondre(200, objet_entite(eid, ents[eid]))
                return self.repondre(404, {"message": "Entity not found."})
            if self.command == "POST" and chemin.startswith("/api/services/"):
                morceaux = chemin[len("/api/services/"):].split("/")
                if len(morceaux) != 2:
                    return self.introuvable()
                domaine, service = morceaux
                journaliser("homeassistant", "POST services/%s/%s %s"
                            % (domaine, service, compact(corps)))
                cibles = (corps or {}).get("entity_id", [])
                if isinstance(cibles, str):
                    cibles = [c.strip() for c in cibles.split(",")]
                changes = []
                for eid in cibles:
                    e = ents.get(eid)
                    if e is None:
                        continue
                    nouveau = self.nouvel_etat(eid.split(".")[0], service, e["state"])
                    if nouveau is None:
                        continue
                    e["state"] = nouveau
                    e["last_changed"] = time.strftime("%Y-%m-%dT%H:%M:%S+00:00", time.gmtime())
                    changes.append(objet_entite(eid, e))
                return self.repondre(200, changes)
        self.introuvable()

    @staticmethod
    def nouvel_etat(domaine, service, actuel):
        """Calcule le nouvel état ; None si le service ne change rien."""
        if domaine == "cover":
            if service == "open_cover":
                return "open"
            if service == "close_cover":
                return "closed"
            if service == "toggle":
                return "closed" if actuel == "open" else "open"
            return None
        if service == "turn_on":
            return "on"
        if service == "turn_off":
            return "off"
        if service == "toggle":
            return "off" if actuel == "on" else "on"
        return None


# --------------------------------------------------------------------------
# 6. ESPHome serveur web — port 8086
# --------------------------------------------------------------------------
class ESPHandler(BaseHTTP):
    appareil = "esphome"

    def traiter(self):
        chemin, _ = self.chemin()
        parts = [p for p in chemin.split("/") if p]
        if self.command == "POST" and len(parts) == 3 and parts[0] == "switch":
            ident, action = parts[1], parts[2]
            if self.headers.get("Content-Length"):
                self.corps()
            with VERROU:
                sw = ETAT["esphome"]
                actuel = sw.get(ident, "OFF")
                if action == "turn_on":
                    sw[ident] = "ON"
                elif action == "turn_off":
                    sw[ident] = "OFF"
                elif action == "toggle":
                    sw[ident] = "OFF" if actuel == "ON" else "ON"
                else:
                    return self.introuvable()
                journaliser("esphome", "POST switch/%s/%s" % (ident, action))
            return self.repondre(200, brut=b"", type_="text/plain")
        if self.command == "GET" and len(parts) == 2 and parts[0] == "switch":
            ident = parts[1]
            with VERROU:
                journaliser("esphome", "GET switch/" + ident)
                etat = ETAT["esphome"].get(ident, "OFF")
            return self.repondre(200, {"id": "switch-" + ident, "state": etat})
        self.introuvable()


# --------------------------------------------------------------------------
# 7. Ampoule WiZ — UDP 38899
# --------------------------------------------------------------------------
def boucle_wiz(sock):
    while True:
        try:
            data, adr = sock.recvfrom(4096)
        except OSError:
            return
        try:
            msg = json.loads(data.decode("utf-8"))
        except Exception:
            continue
        methode = msg.get("method")
        with VERROU:
            w = ETAT["wiz"]
            if methode == "getPilot":
                journaliser("wiz", "getPilot")
                rep = {"method": "getPilot",
                       "result": {"state": w["state"], "dimming": w["dimming"]}}
            elif methode == "setPilot":
                params = msg.get("params", {}) or {}
                journaliser("wiz", "setPilot " + compact(params))
                if "state" in params:
                    w["state"] = bool(params["state"])
                if "dimming" in params:
                    w["dimming"] = params["dimming"]
                rep = {"method": "setPilot", "result": {"success": True}}
            else:
                journaliser("wiz", "inconnu %s" % methode)
                rep = {"method": methode, "error": {"code": -32601, "message": "Method not found"}}
        if "id" in msg:
            rep["id"] = msg["id"]
        try:
            sock.sendto(json.dumps(rep).encode("utf-8"), adr)
        except OSError:
            pass


# --------------------------------------------------------------------------
# 8. Yeelight — TCP 55443 (JSON terminé par \r\n)
# --------------------------------------------------------------------------
class YeelightHandler(socketserver.StreamRequestHandler):
    def handle(self):
        while True:
            try:
                ligne = self.rfile.readline()
            except OSError:
                return
            if not ligne:
                return
            ligne = ligne.strip()
            if not ligne:
                continue
            try:
                msg = json.loads(ligne.decode("utf-8"))
            except Exception:
                continue
            rep = self.executer(msg)
            try:
                self.wfile.write((json.dumps(rep, separators=(",", ":")) + "\r\n").encode("utf-8"))
                self.wfile.flush()
            except OSError:
                return

    @staticmethod
    def executer(msg):
        ident = msg.get("id", 1)
        methode = msg.get("method", "")
        params = msg.get("params", []) or []
        with VERROU:
            y = ETAT["yeelight"]
            journaliser("yeelight", "%s %s" % (methode, json.dumps(params, ensure_ascii=False)))
            if methode == "set_power":
                y["power"] = "on" if (params and params[0] == "on") else "off"
            elif methode == "toggle":
                y["power"] = "off" if y["power"] == "on" else "on"
            elif methode == "set_bright":
                if params:
                    y["bright"] = params[0]
            elif methode == "get_prop":
                valeurs = []
                for p in params:
                    valeurs.append(str(y.get(p, "")))
                return {"id": ident, "result": valeurs}
            else:
                return {"id": ident, "error": {"code": -1, "message": "unsupported method"}}
        return {"id": ident, "result": ["ok"]}


class ServeurTCP(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


# --------------------------------------------------------------------------
# 9. Télé Samsung — WSS 8002 (certificat auto-signé généré avec openssl)
# --------------------------------------------------------------------------
def fabriquer_certificat(dossier):
    cert = os.path.join(dossier, "cert.pem")
    cle = os.path.join(dossier, "cle.pem")
    cmd = ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes",
           "-keyout", cle, "-out", cert, "-days", "2", "-subj", "/CN=10.0.2.2",
           "-addext", "subjectAltName=IP:10.0.2.2,IP:127.0.0.1,DNS:localhost"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:  # anciens openssl sans -addext
        cmd = [c for c in cmd if c not in ("-addext", "subjectAltName=IP:10.0.2.2,IP:127.0.0.1,DNS:localhost")]
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode != 0:
            raise RuntimeError("openssl a échoué : " + r.stderr)
    return cert, cle


def gerer_tele(ws):
    """Un client WebSocket de la télé : envoie ms.channel.connect puis journalise."""
    try:
        chemin = ws.request.path
    except AttributeError:
        chemin = getattr(ws, "path", "")
    u = urlsplit(chemin)
    q = parse_qs(u.query)
    token_recu = (q.get("token") or [""])[0]
    journaliser("tele", "connexion %s token=%s" % (u.path, token_recu or "-"))
    if u.path != "/api/v2/channels/samsung.remote.control":
        ws.close(1008, "chemin inconnu")
        return
    # Avec ou sans token valide : la télé répond ms.channel.connect avec son jeton
    ws.send(json.dumps({"event": "ms.channel.connect",
                        "data": {"token": JETON_TELE, "clients": []}}))
    for message in ws:
        if isinstance(message, bytes):
            message = message.decode("utf-8", "replace")
        try:
            msg = json.loads(message)
        except Exception:
            journaliser("tele", "message illisible " + message[:100])
            continue
        if msg.get("method") == "ms.remote.control":
            touche = (msg.get("params") or {}).get("DataOfCmd")
            with VERROU:
                ETAT["tele"]["touches"].append(touche)
            journaliser("tele", "touche " + str(touche))
        else:
            journaliser("tele", "message " + message[:100])


def creer_serveur_tele(dossier):
    from websockets.sync.server import serve  # installé par le script appelant
    cert, cle = fabriquer_certificat(dossier)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(cert, cle)
    try:
        return serve(gerer_tele, HOTE, 8002, ssl=ctx)
    except TypeError:  # versions anciennes de websockets
        return serve(gerer_tele, HOTE, 8002, ssl_context=ctx)


# --------------------------------------------------------------------------
# 10. Journal de vérification — port 8090
# --------------------------------------------------------------------------
class JournalHandler(BaseHTTP):
    def traiter(self):
        chemin, _ = self.chemin()
        with VERROU:
            if chemin == "/journal":
                return self.repondre(200, list(JOURNAL))
            if chemin == "/etat":
                return self.repondre(200, copy.deepcopy(ETAT))
            if chemin == "/raz":
                remise_a_zero()
                return self.repondre(200, {"ok": True})
        self.introuvable()


# --------------------------------------------------------------------------
# Programme principal
# --------------------------------------------------------------------------
def lancer(fonction, nom):
    t = threading.Thread(target=fonction, name=nom, daemon=True)
    t.start()
    return t


def main():
    remise_a_zero()
    # SIGTERM = arrêt propre (supprime le dossier temporaire du certificat)
    signal.signal(signal.SIGTERM, lambda *a: (_ for _ in ()).throw(KeyboardInterrupt()))
    dossier = tempfile.mkdtemp(prefix="simdomo-")
    serveurs = []
    try:
        # Liaison de tous les ports AVANT d'annoncer « prêt »
        http = [(8081, HueHandler), (8082, Shelly2Handler), (8083, Shelly1Handler),
                (8084, TasmotaHandler), (8085, HAHandler), (8086, ESPHandler),
                (8090, JournalHandler)]
        for port, classe in http:
            srv = serveur_http(port, classe)
            serveurs.append(srv)
            lancer(srv.serve_forever, "http-%d" % port)

        udp = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        udp.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        udp.bind((HOTE, 38899))
        lancer(lambda: boucle_wiz(udp), "wiz")

        tcp = ServeurTCP((HOTE, 55443), YeelightHandler)
        serveurs.append(tcp)
        lancer(tcp.serve_forever, "yeelight")

        tele = creer_serveur_tele(dossier)
        serveurs.append(tele)
        lancer(tele.serve_forever, "tele-wss")

        print("SIMULATEUR PRET", flush=True)
        while True:
            time.sleep(3600)
    except KeyboardInterrupt:
        pass
    finally:
        # Nettoyage d'abord (le certificat), puis sortie immédiate : les
        # fils sont des démons, inutile d'attendre leur arrêt.
        shutil.rmtree(dossier, ignore_errors=True)
        sys.stdout.flush()
        os._exit(0)


if __name__ == "__main__":
    main()
