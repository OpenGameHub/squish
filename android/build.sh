#!/bin/bash
# Packs the web game into android/squish.apk. Run again after any change to the game.
# Needs: brew install openjdk@21 && brew install --cask android-commandlinetools
#        sdkmanager "platforms;android-36" "build-tools;36.0.0"
set -euo pipefail
cd "$(dirname "$0")"
export JAVA_HOME="${JAVA_HOME:-/opt/homebrew/opt/openjdk@21}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_HOME:-/opt/homebrew/share/android-commandlinetools}"
BT="$SDK/build-tools/36.0.0"
JAR="$SDK/platforms/android-36/android.jar"
# Android only installs an update signed with the same key, so keep a backup of this file.
KEY=squish.keystore

rm -rf build
mkdir -p build/assets build/classes
cp -R ../index.html ../style.css ../src build/assets/

"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -A build/assets -o build/app.apk build/res.zip
javac --release 11 -classpath "$JAR" -d build/classes java/io/github/opengamehub/squish/*.java
"$BT/d8" --release --min-api 26 --lib "$JAR" --output build build/classes/io/github/opengamehub/squish/*.class
(cd build && zip -q app.apk classes.dex)
"$BT/zipalign" -f 4 build/app.apk build/aligned.apk

[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass squish-game -alias squish \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Squish"
"$BT/apksigner" sign --ks "$KEY" --ks-pass pass:squish-game --out squish.apk build/aligned.apk
"$BT/apksigner" verify squish.apk
rm -rf build squish.apk.idsig
echo "Built $PWD/squish.apk"
