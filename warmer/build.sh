#!/usr/bin/env bash
# Сборка APK без Gradle. Нужны: JDK 17+, Android SDK (platforms;android-34, build-tools;35.0.0).
# Использование: ANDROID_HOME=/path/to/sdk ./build.sh   → build/warmer.apk
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:?Укажите ANDROID_HOME}"
BT="$SDK/build-tools/${BUILD_TOOLS:-35.0.0}"; JAR="$SDK/platforms/android-34/android.jar"
KS="${KEYSTORE:-$HOME/.android/warmer.keystore}"
rm -rf build && mkdir -p build/assets build/res build/gen build/classes
cp -r res/. build/res/
"$BT/aapt2" compile --dir build/res -o build/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -o build/base.apk build/res.zip --java build/gen
# код
javac -source 8 -target 8 -bootclasspath "$JAR" -classpath "$JAR:$BT/core-lambda-stubs.jar" -d build/classes -nowarn -Xlint:-options \
  $(find src build/gen -name '*.java')
(cd build/classes && jar cf ../classes.jar .)
"$BT/d8" --release --min-api 24 --lib "$JAR" --output build build/classes.jar
(cd build && cp base.apk unsigned.apk && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 build/unsigned.apk build/aligned.apk
# подпись
if [ ! -f "$KS" ]; then mkdir -p "$(dirname "$KS")"; keytool -genkeypair -keystore "$KS" -storepass android -keypass android -alias warmer -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Warmer" >/dev/null 2>&1; fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android --ks-key-alias warmer --out build/warmer.apk build/aligned.apk
"$BT/apksigner" verify build/warmer.apk && echo "Готово: $(pwd)/build/warmer.apk"
