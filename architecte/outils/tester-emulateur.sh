#!/bin/bash
# Essai sur téléphone virtuel : installe l'APK, l'ouvre, lance l'essai intégré, capture l'écran, vérifie le résultat.
set -u
NOM="$1"; APK="$2"; SORTIE="captures/$NOM"; PAQUET="fr.monarchitecte"; mkdir -p "$SORTIE"
adb wait-for-device
adb shell settings put global window_animation_scale 0 || true
adb shell input keyevent KEYCODE_WAKEUP || true
adb shell wm dismiss-keyguard || true
# le message « l'écran d'accueil ne répond pas » du téléphone virtuel ne doit pas bloquer l'essai
adb shell settings put global hide_error_dialogs 1 || true
adb shell svc power stayon true || true
sleep 2
adb install -r -g "$APK" || { echo "ECHEC installation" | tee "$SORTIE/journal.txt"; exit 1; }
adb logcat -G 16M || true
adb logcat -c
adb shell am start -n "$PAQUET/.MainActivity"
sleep 10; adb exec-out screencap -p > "$SORTIE/0-accueil.png"
adb shell am start -n "$PAQUET/.MainActivity" --ez autotest true
FIN=""; n=1; DEBUT=$SECONDS; PROCHAINE=$((SECONDS + 8))
while [ $((SECONDS - DEBUT)) -lt 780 ]; do
  sleep 2
  adb logcat -d -s ARCHITECTE:I > "$SORTIE/journal.txt"
  if [ $SECONDS -ge $PROCHAINE ] && [ $n -le 60 ]; then adb exec-out screencap -p > "$SORTIE/$n.png"; n=$((n+1)); PROCHAINE=$((SECONDS + 10)); fi
  FIN=$(grep -oE 'AUTOTEST FIN (OK|ECHEC)' "$SORTIE/journal.txt" | tail -1)
  if [ -n "$FIN" ]; then break; fi
  if adb logcat -d -b crash | grep -q "Process: $PAQUET"; then break; fi
done
sleep 2; adb exec-out screencap -p > "$SORTIE/fin.png"
adb logcat -d -s ARCHITECTE:I > "$SORTIE/journal.txt"
adb logcat -d > "$SORTIE/logcat-complet.txt"
cat "$SORTIE/journal.txt"
echo "--- journal des plantages ---"; adb logcat -d -b crash | tail -80 | tee "$SORTIE/plantages.txt"
if grep -A3 'FATAL EXCEPTION' "$SORTIE/logcat-complet.txt" "$SORTIE/plantages.txt" | grep -q "Process: $PAQUET"; then
  echo "ECHEC plantage" | tee -a "$SORTIE/journal.txt"; exit 1
fi
if [ "$FIN" != "AUTOTEST FIN OK" ]; then echo "ECHEC : ${FIN:-pas de fin en 13 minutes}" | tee -a "$SORTIE/journal.txt"; exit 1; fi
echo "REUSSITE $NOM"
