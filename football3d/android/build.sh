#!/usr/bin/env bash
# Сборка APK без Gradle. Нужны: JDK 17+, Android SDK (platforms;android-34, build-tools;35.0.0).
# Использование: ANDROID_HOME=/path/to/sdk ./build.sh   → build/football3d.apk
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?Укажите ANDROID_HOME}"
BT="$SDK/build-tools/${BUILD_TOOLS:-35.0.0}"; JAR="$SDK/platforms/android-34/android.jar"
KS="${KEYSTORE:-$HOME/.android/fb3d.keystore}"
rm -rf build && mkdir -p build/assets build/res build/gen build/classes
# ресурсы и игра
cp -r res/. build/res/
sed 's#https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js#three.min.js#' ../index.html > build/assets/index.html
if [ ! -f .cache/three.min.js ]; then mkdir -p .cache && curl -fsSL -o .cache/three.min.js https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js; fi
cp .cache/three.min.js build/assets/
"$BT/aapt2" compile --dir build/res -o build/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A build/assets -o build/base.apk build/res.zip --java build/gen
# код
javac -source 8 -target 8 -bootclasspath "$JAR" -classpath "$JAR:$BT/core-lambda-stubs.jar" -d build/classes -nowarn -Xlint:-options \
  $(find src build/gen -name '*.java')
(cd build/classes && jar cf ../classes.jar .)
"$BT/d8" --release --min-api 24 --lib "$JAR" --output build build/classes.jar
(cd build && cp base.apk unsigned.apk && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
# подпись
if [ ! -f "$KS" ]; then mkdir -p "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias fb3d -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Football 3D" >/dev/null 2>&1; fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android --ks-key-alias fb3d --out build/football3d.apk build/aligned.apk
"$BT/apksigner" verify build/football3d.apk && echo "Готово: $(pwd)/build/football3d.apk"
