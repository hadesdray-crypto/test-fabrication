#!/bin/bash
mkdir -p cap; V=outils/verif; P=fr.mairie.assistant; adb wait-for-device; adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard
adb install -r $V/mairie14.apk || exit 1
for x in READ_CALENDAR ACCESS_FINE_LOCATION ACCESS_COARSE_LOCATION; do adb shell pm grant $P android.permission.$x; done
adb logcat -c; adb shell am start -n $P/.MainActivity; sleep 14; adb exec-out screencap -p > cap/m1.png
adb shell "am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Bonjour, demande de copie de l acte de naissance' -n $P/.MainActivity"; sleep 6; adb exec-out screencap -p > cap/m2-texte.png
n=3; for f in doc.pdf doc.docx photo.png; do
  adb push $V/$f /sdcard/Download/$f >/dev/null; adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Download/$f >/dev/null; sleep 4
  ID=$(adb shell "content query --uri content://media/external/file --projection _id:_display_name" | grep "$f" | tail -1 | sed -E 's/.*_id=([0-9]+).*/\1/'); echo "document $f id=$ID"
  case $f in *.pdf) T=application/pdf;; *.docx) T=application/vnd.openxmlformats-officedocument.wordprocessingml.document;; *) T=image/png;; esac
  adb shell am start -a android.intent.action.SEND -t $T --eu android.intent.extra.STREAM content://media/external/file/$ID --grant-read-uri-permission -n $P/.MainActivity; sleep 12; adb exec-out screencap -p > cap/m$n-$f.png; adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml | grep -oE 'text="[^"]{12,300}"' | head -8; n=$((n+1)); done
adb shell input keyevent KEYCODE_BACK; sleep 1; for i in 1 2 3 4 5 6 7; do adb shell input keyevent KEYCODE_BACK; sleep 1; done; adb exec-out screencap -p > cap/m6-retour.png; adb shell input keyevent KEYCODE_BACK
adb shell monkey -p $P --throttle 100 --pct-syskeys 0 --pct-anyevent 0 -s 5 -v 2000 | grep -aE "Events injected|\*\*|CRASH"
adb exec-out screencap -p > cap/m7.png; adb logcat -d > cap/m.txt; adb shell am force-stop $P
echo "BILAN mairie plantages=$(grep -aE "FATAL EXCEPTION|ANR in $P" cap/m.txt | wc -l) erreurs=$(grep -ac Uncaught cap/m.txt)"; grep -aE "FATAL EXCEPTION|Uncaught" -A8 cap/m.txt | cut -c1-220 | head -30
P=fr.hadesdray.maisonelodie; adb install -r elodie.apk; adb logcat -c; adb shell am start -n $P/.MainActivity; sleep 25; adb exec-out screencap -p > cap/e1.png
S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}
for y in 440 460 480; do adb shell input swipe $((W*25/100)) $y $((W*72/100)) $((y+20)) 700; done; adb exec-out screencap -p > cap/e2-gratte.png
adb shell monkey -p $P --throttle 100 --pct-syskeys 0 --pct-anyevent 0 -s 11 -v 2000 | grep -aE "Events injected|\*\*|CRASH"
adb exec-out screencap -p > cap/e3.png; adb logcat -d > cap/e.txt; echo "BILAN elodie plantages=$(grep -aE "FATAL EXCEPTION|ANR in $P" cap/e.txt | wc -l) erreurs=$(grep -ac Uncaught cap/e.txt)"; exit 0
