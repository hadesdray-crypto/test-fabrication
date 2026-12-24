#!/bin/bash
# Installe chaque appli, l'ouvre, touche partout, relève plantages et erreurs, la rouvre.
mkdir -p cap; adb wait-for-device; adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard
for a in elodie tifa papa mairie; do
  case $a in elodie) P=fr.hadesdray.maisonelodie;; papa) P=fr.superpapa;; mairie) P=fr.mairie.assistant;; tifa) P=$($ANDROID_HOME/build-tools/$(ls $ANDROID_HOME/build-tools | tail -1)/aapt2 dump packagename tifa.apk);; esac
  echo "##### $a ($P)"
  adb install -r -g $a.apk || { echo "BILAN $a ECHEC installation"; continue; }
  adb logcat -c; adb logcat -b crash -c
  adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 25
  adb exec-out screencap -p > cap/$a-1.png
  adb shell monkey -p $P --throttle 120 --pct-syskeys 0 --pct-anyevent 0 -s 11 -v 2500 > cap/$a-monkey.txt 2>&1; tail -3 cap/$a-monkey.txt
  adb exec-out screencap -p > cap/$a-2.png
  adb shell am force-stop $P; sleep 2
  adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep 15
  adb exec-out screencap -p > cap/$a-3.png
  adb shell pidof $P >/dev/null && V=ouverte || V=FERMEE
  adb logcat -d > cap/$a-journal.txt
  N=$(grep -aE "FATAL EXCEPTION|ANR in $P|Process $P .*has died" cap/$a-journal.txt | wc -l)
  grep -aE "FATAL EXCEPTION|ANR in|Uncaught" -A6 cap/$a-journal.txt | cut -c1-240 | head -40
  echo "BILAN $a : appli $V après réouverture, plantages=$N, erreurs de page=$(grep -ac 'Uncaught' cap/$a-journal.txt)"
  adb shell am force-stop $P
done
exit 0
