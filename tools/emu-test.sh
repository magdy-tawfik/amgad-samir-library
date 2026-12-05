#!/bin/bash
mkdir -p out
adb install -r -g android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -n com.magdy.amgadsamir/.MainActivity
done_marker=0; seen=0
for i in $(seq 1 400); do
  sleep 2
  adb logcat -d > out/logcat.txt
  grep -a "AUTOTEST" out/logcat.txt | sed 's/.*AUTOTEST/AUTOTEST/' > out/autotest.txt
  total=$(grep -ac "AUTOTEST SHOT\|AUTOTEST SRC" out/autotest.txt)
  while [ "$seen" -lt "$total" ]; do
    seen=$((seen+1))
    line=$(grep -a "AUTOTEST SHOT\|AUTOTEST SRC" out/autotest.txt | sed -n "${seen}p")
    name=$(echo "$line" | awk '{print $3}'); kind=$(echo "$line" | awk '{print $2}')
    if [ "$kind" = "SRC" ]; then
      sleep 5
      adb shell dumpsys activity activities | grep -m2 -E "topResumedActivity|mResumedActivity" > "out/src-$name.txt"
      adb exec-out screencap -p > "out/src-$name.png"
      adb shell am start -n com.magdy.amgadsamir/.MainActivity >/dev/null
    elif [ "$name" = "web-watch" ]; then
      sleep 20; adb exec-out screencap -p > out/shot-web-loaded.png
      adb shell input tap 160 190; sleep 12
      adb exec-out screencap -p > out/shot-web-playing.png
      adb shell dumpsys audio > out/audio-web.txt
      adb shell dumpsys media_session > out/media_session-web.txt
      sleep 5; adb exec-out screencap -p > out/shot-web-playing2.png
      adb shell input keyevent BACK; sleep 2
    elif [ "$name" = "bg-home" ]; then
      adb shell input keyevent KEYCODE_HOME; sleep 6
      adb shell dumpsys media_session > out/media_session-bg.txt
      adb shell dumpsys audio > out/audio-bg.txt
      adb shell cmd statusbar expand-notifications; sleep 3
      adb exec-out screencap -p > out/shot-notification.png
      adb shell dumpsys notification --noredact > out/notification-dump.txt
      adb shell cmd statusbar collapse; sleep 1
      adb exec-out screencap -p > out/shot-bg-home-screen.png
      sleep 12
      adb shell dumpsys media_session > out/media_session-bg-later.txt
      adb shell am start -n com.magdy.amgadsamir/.MainActivity >/dev/null
    else
      sleep 1
      adb exec-out screencap -p > "out/shot-$name.png"
      case "$name" in audio*) adb shell dumpsys media_session > "out/media_session-$name.txt"; adb shell dumpsys audio > "out/audio-$name.txt";; esac
    fi
  done
  grep -aq "AUTOTEST DONE" out/autotest.txt && break
done
grep -a "RESULT" out/autotest.txt > out/results.txt
grep -aiE "chromium.*(error|denied)|FATAL|AndroidRuntime" out/logcat.txt | head -40 > out/errors.txt
