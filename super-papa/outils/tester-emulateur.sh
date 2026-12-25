#!/bin/bash
# Test sur téléphone virtuel : installe l'APK, lance le test intégré, capture l'écran, vérifie le résultat.
set -u
NOM="$1"; APK="$2"; TRAD="${3:-false}"; SHA="${4:-}"; SORTIE="captures/$NOM"; mkdir -p "$SORTIE"
adb wait-for-device
# Objets connectés simulés sur l'ordinateur hôte (joignables depuis l'émulateur à l'adresse 10.0.2.2)
pip install -q websockets >/dev/null 2>&1 || true
python3 "$(dirname "$0")/simulateur-domotique.py" > "$SORTIE/simulateur.txt" 2>&1 &
for i in $(seq 1 20); do grep -q "SIMULATEUR PRET" "$SORTIE/simulateur.txt" && break; sleep 1; done
SIMU=false; grep -q "SIMULATEUR PRET" "$SORTIE/simulateur.txt" && SIMU=true
adb shell settings put global window_animation_scale 0 || true
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# le message « l'écran d'accueil ne répond pas » du téléphone virtuel ne doit pas bloquer l'essai
adb shell settings put global hide_error_dialogs 1 || true
adb shell svc power stayon true || true
sleep 2
adb install -r -g "$APK" || { echo "ECHEC installation"; exit 1; }
adb logcat -c
adb shell am start -n fr.superpapa/.MainActivity
sleep 6; adb exec-out screencap -p > "$SORTIE/0-accueil.png"
adb shell am start -n fr.superpapa/.MainActivity --ez autotest true --ez traduction "$TRAD" --es sha "$SHA" --ez simu "$SIMU"
FIN=""; n=1
for s in $(seq 1 380); do
  sleep 2
  adb logcat -d -s SUPERPAPA:I > "$SORTIE/journal.txt"
  if [ $((s % 4)) -eq 0 ] && [ $n -lt 12 ]; then adb exec-out screencap -p > "$SORTIE/$n.png"; n=$((n+1)); fi
  if grep -q 'AUTOTEST FIN' "$SORTIE/journal.txt"; then FIN=$(grep -o 'AUTOTEST FIN [A-Z]*' "$SORTIE/journal.txt" | tail -1); break; fi
done
sleep 2; adb exec-out screencap -p > "$SORTIE/fin.png"
adb logcat -d > "$SORTIE/logcat-complet.txt"
cat "$SORTIE/journal.txt"
echo "--- journal des plantages ---"; adb logcat -d -b crash | tail -80
grep -E 'FATAL EXCEPTION' -A12 "$SORTIE/logcat-complet.txt" | head -40
if grep -q 'FATAL EXCEPTION' "$SORTIE/logcat-complet.txt"; then echo "ECHEC plantage"; exit 1; fi
if [ "$FIN" != "AUTOTEST FIN OK" ]; then echo "ECHEC : ${FIN:-pas de fin}"; exit 1; fi
echo "REUSSITE $NOM"
