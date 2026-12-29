#!/usr/bin/env bash
# Opens the release app on a running emulator, plays a little and saves screenshots and the log.
set -euo pipefail
mkdir -p android-check
shot() { adb exec-out screencap -p > "android-check/$1.png"; }
tap() { adb shell input tap "$1" "$2"; }

adb install android/app/build/outputs/apk/release/app-release.apk
adb logcat -c
adb shell monkey -p com.tapheist.app -c android.intent.category.LAUNCHER 1
sleep 20; shot 1-first-start
tap 540 1200; sleep 2; shot 2-after-tap
for _ in 1 2 3 4 5 6; do tap 540 1200; sleep 1; done
shot 3-playing
sleep 5; shot 4-later
adb shell input keyevent KEYCODE_BACK; sleep 2; shot 5-after-back
adb shell am force-stop com.tapheist.app
adb shell monkey -p com.tapheist.app -c android.intent.category.LAUNCHER 1
sleep 12; shot 6-second-start

# One small picture of all the screens goes into the log, so they can be checked without downloading the artifact.
if pip install --quiet --break-system-packages pillow; then
  python3 - <<'PY'
import base64, glob, io
from PIL import Image
shots = [Image.open(p).convert('RGB') for p in sorted(glob.glob('android-check/*.png'))]
shots = [s.resize((360, s.height * 360 // s.width)) for s in shots]
sheet = Image.new('RGB', (360 * len(shots), shots[0].height))
for i, s in enumerate(shots):
    sheet.paste(s, (360 * i, 0))
out = io.BytesIO()
sheet.save(out, 'JPEG', quality=70)
print('SCREENS ' + base64.b64encode(out.getvalue()).decode())
PY
fi

adb logcat -d > android-check/log.txt
if grep -E "FATAL EXCEPTION|ReactNativeJS.*(Error|Exception)" android-check/log.txt; then echo "The app crashed or logged an error"; exit 1; fi
adb shell pidof com.tapheist.app
