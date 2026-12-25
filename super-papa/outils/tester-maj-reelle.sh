#!/bin/bash
# Vraie mise à jour, comme chez l'utilisateur : la version précédente est installée,
# elle doit proposer toute seule la nouvelle, on valide, et la nouvelle version doit être installée.
set -u
ANCIEN="$1"; CODE="$2"; SORTIE="captures/mise-a-jour-reelle"; mkdir -p "$SORTIE"
adb wait-for-device; adb shell settings put global hide_error_dialogs 1 || true; adb shell input keyevent KEYCODE_WAKEUP || true; adb shell wm dismiss-keyguard || true
adb install -r -g "$ANCIEN" || { echo "ECHEC installation ancienne version"; exit 1; }
adb shell appops set fr.superpapa REQUEST_INSTALL_PACKAGES allow || true
ecran() { adb shell rm -f /sdcard/ui.xml; adb shell uiautomator dump /sdcard/ui.xml 2>&1 | tail -1; adb pull -q /sdcard/ui.xml "$SORTIE/ui.xml" >/dev/null 2>&1; }
toucher() { # touche le premier élément dont le texte correspond
  python3 - "$SORTIE/ui.xml" "$1" <<'PY'
import re, sys
x = open(sys.argv[1], encoding="utf-8", errors="ignore").read()
for m in re.finditer(r'<node [^>]*>', x):
    n = m.group(0)
    t = (re.search(r' text="([^"]*)"', n) or [None, ""])[1] + " " + (re.search(r'content-desc="([^"]*)"', n) or [None, ""])[1]
    if re.search(sys.argv[2], t.strip(), re.I):
        b = re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n)
        if b:
            a = list(map(int, b.groups())); print((a[0]+a[2])//2, (a[1]+a[3])//2); break
PY
}
version() { adb shell dumpsys package fr.superpapa | grep -o 'versionCode=[0-9]*' | head -1 | cut -d= -f2; }
echo "Version installée au départ : $(version), attendue après mise à jour : $CODE"
PROPOSEE=""
for essai in $(seq 1 4); do # le serveur de fichiers peut garder l'ancienne version quelques minutes
  adb shell am force-stop fr.superpapa; adb shell am start -n fr.superpapa/.MainActivity >/dev/null
  for s in $(seq 1 12); do sleep 3; ecran; p=$(toucher "Mettre à jour maintenant"); [ -n "$p" ] && { PROPOSEE="$p"; break 2; }; done
  adb exec-out screencap -p > "$SORTIE/essai-$essai.png"; grep -oE 'text="[^"]{2,70}"' "$SORTIE/ui.xml" | head -30; adb logcat -d -s SUPERPAPA:I | tail -8
  echo "Pas encore de proposition (essai $essai), nouvel essai dans 30 s"; sleep 30
done
adb exec-out screencap -p > "$SORTIE/1-proposition.png"
[ -z "$PROPOSEE" ] && { echo "ECHEC : la mise à jour n'a pas été proposée toute seule"; exit 1; }
echo "Fenêtre de mise à jour ouverte toute seule : on valide"
adb shell input tap $PROPOSEE
for s in $(seq 1 60); do
  sleep 3
  [ "$(version)" = "$CODE" ] && break
  ecran; p=$(toucher "^(Mettre à jour|Update|UPDATE|Installer|Install|INSTALL)$"); [ -n "$p" ] && { adb exec-out screencap -p > "$SORTIE/2-validation-android.png"; adb shell input tap $p; }
done
sleep 3; adb exec-out screencap -p > "$SORTIE/3-apres.png"
V=$(version); echo "Version après mise à jour : $V"
[ "$V" = "$CODE" ] || { echo "ECHEC : la nouvelle version n'est pas installée"; exit 1; }
adb shell am start -n fr.superpapa/.MainActivity >/dev/null; sleep 8; adb exec-out screencap -p > "$SORTIE/4-nouvelle-version.png"
adb logcat -d -b crash | tail -60; adb logcat -d | grep -aE "fr.superpapa|SUPERPAPA|AndroidRuntime|am_kill|lowmemory" | tail -60; adb shell dumpsys activity activities | grep -m3 -i resumed; for z in 1 2 3; do adb shell pidof fr.superpapa && break; adb shell am start -n fr.superpapa/.MainActivity; sleep 12; done; adb exec-out screencap -p > "$SORTIE/5-encore.png"; adb shell pidof fr.superpapa >/dev/null || { echo "ECHEC : la nouvelle version ne démarre pas"; exit 1; }
echo "REUSSITE mise à jour réelle vers la version $CODE"
