#!/bin/zsh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WRAPPER="$ROOT/android-wrapper"
SDK="${ANDROID_SDK_ROOT:-/Users/fcoders/Library/Android/sdk}"
BUILD_TOOLS="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
OUT="$WRAPPER/out"
WORK="$WRAPPER/.build"

[[ -f "$PLATFORM" ]] || { echo "Android platform not found: $PLATFORM" >&2; exit 1; }
[[ -x "$BUILD_TOOLS/aapt2" ]] || { echo "Android build tools not found: $BUILD_TOOLS" >&2; exit 1; }

rm -rf "$WORK" "$OUT"
mkdir -p "$WORK"/assets "$WORK"/gen "$WORK"/classes "$OUT" "$WRAPPER/res/drawable"

if [[ ! -f "$ROOT/dist/client/index.html" ]]; then
  echo "Production build missing; run npm run build first." >&2
  exit 1
fi

cp -R "$ROOT/dist/client/." "$WORK/assets/"
cp "$ROOT/public/logo.png" "$WRAPPER/res/drawable/icon.png"

"$BUILD_TOOLS/aapt2" compile \
  --dir "$WRAPPER/res" \
  -o "$WORK/compiled-res.zip"

"$BUILD_TOOLS/aapt2" link \
  -o "$WORK/base-unsigned.apk" \
  -I "$PLATFORM" \
  --manifest "$WRAPPER/AndroidManifest.xml" \
  --java "$WORK/gen" \
  --min-sdk-version 23 \
  --target-sdk-version 35 \
  --version-code 1 \
  --version-name 1.0.0 \
  --auto-add-overlay \
  "$WORK/compiled-res.zip"

mkdir -p "$WORK/classes/com/pandaprep"
javac -source 8 -target 8 -encoding UTF-8 \
  -classpath "$PLATFORM" \
  -d "$WORK/classes" \
  "$WORK/gen/com/pandaprep/R.java" \
  "$WRAPPER/src/com/pandaprep/MainActivity.java"

mkdir -p "$WORK/dex"
typeset -a CLASS_FILES
CLASS_FILES=( "$WORK"/classes/**/*.class(N) )
"$BUILD_TOOLS/d8" \
  --min-api 23 \
  --output "$WORK/dex" \
  "${CLASS_FILES[@]}"

cp "$WORK/dex/classes.dex" "$WORK/classes.dex"
cp "$WORK/base-unsigned.apk" "$WORK/with-dex.apk"
"$BUILD_TOOLS/aapt2" dump packagename "$WORK/with-dex.apk" >/dev/null

cd "$WORK"
zip -q -r with-dex.apk assets
zip -q with-dex.apk classes.dex

"$BUILD_TOOLS/zipalign" -f 4 with-dex.apk "$OUT/PandaPrep-release-unsigned.apk"

# Signing uses operator-provided secrets; never generate a release key with a fixed password.
KEYSTORE="${PANDAPREP_ANDROID_KEYSTORE:-$WRAPPER/pandaprep-release.keystore}"
if [[ ! -f "$KEYSTORE" || -z "${PANDAPREP_ANDROID_STORE_PASSWORD:-}" ]]; then
  echo "Unsigned APK is ready: $OUT/PandaPrep-release-unsigned.apk"
  echo "To sign, set PANDAPREP_ANDROID_KEYSTORE and PANDAPREP_ANDROID_STORE_PASSWORD."
  exit 0
fi
export PANDAPREP_ANDROID_KEY_PASSWORD="${PANDAPREP_ANDROID_KEY_PASSWORD:-$PANDAPREP_ANDROID_STORE_PASSWORD}"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass env:PANDAPREP_ANDROID_STORE_PASSWORD \
  --key-pass env:PANDAPREP_ANDROID_KEY_PASSWORD \
  --ks-key-alias "${PANDAPREP_ANDROID_KEY_ALIAS:-pandaprep}" \
  --out "$OUT/PandaPrep-release.apk" \
  "$OUT/PandaPrep-release-unsigned.apk"
"$BUILD_TOOLS/apksigner" verify --verbose "$OUT/PandaPrep-release.apk"
ls -lh "$OUT/PandaPrep-release.apk"
