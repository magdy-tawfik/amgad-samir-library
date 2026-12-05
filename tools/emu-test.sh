#!/bin/bash
mkdir -p out
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -n com.magdy.amgadsamir/.MainActivity
sleep 35
adb exec-out screencap -p > out/shot1.png
sleep 10
adb exec-out screencap -p > out/shot2.png
adb shell dumpsys audio > out/audio.txt
adb shell dumpsys media_session > out/media_session.txt
adb logcat -d > out/logcat.txt; grep -iE "chromium.*(error|denied|blocked)|soundcloud" out/logcat.txt | head -40 > out/web-errors.txt || true
grep -i "AUTOTEST" out/logcat.txt > out/autotest.txt || true
grep -iE "AudioTrack|player state|started|PlayerBase" out/audio.txt | head -30 > out/audio-summary.txt || true
