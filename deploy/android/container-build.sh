#!/usr/bin/env bash
set -euo pipefail
mkdir -p /work/source /out
# El checkout del anfitrión se monta en solo lectura; Gradle y Cargo viven aquí.
tar -C /project --exclude='./.git' --exclude='./node_modules' --exclude='./dist' --exclude='./dist-apk' --exclude='./src-tauri/target' --exclude='./src-tauri/gen' --exclude='./secrets' --exclude='./.env' --exclude='./.env.local' -cf - . | tar -C /work/source -xf -
cd /work/source
cp -a /opt/deps/node_modules .
if [[ ! -f src-tauri/Cargo.lock ]]; then
  (cd src-tauri && cargo generate-lockfile)
fi
./node_modules/.bin/tauri icon public/logo.png --ios-color '#F7F6F2'
./node_modules/.bin/tauri android init --ci --skip-targets-install
# Es posible que una nueva plantilla exija una plataforma adicional; la instala el contenedor.
api=$(grep -E 'compileSdk[ =]+' src-tauri/gen/android/app/build.gradle.kts | grep -oE '[0-9]+' | head -1 || true)
if [[ -n "$api" ]]; then sdkmanager "platforms;android-$api"; fi
python3 deploy/android/prepare-native.py
./node_modules/.bin/tauri android build --ci --apk --target aarch64 armv7
mapfile -t apks < <(find src-tauri/gen/android/app/build/outputs/apk -type f -name '*release*.apk')
[[ ${#apks[@]} -eq 1 ]] || { echo "Esperaba exactamente un APK de release, encontré ${#apks[@]}" >&2; exit 1; }
[[ -r /signing/release.jks ]] || { echo "Falta la clave de firma /signing/release.jks." >&2; exit 1; }
: "${ANDROID_KEY_ALIAS:?Define ANDROID_KEY_ALIAS}"
: "${ANDROID_KEYSTORE_PASSWORD:?Define ANDROID_KEYSTORE_PASSWORD}"
: "${ANDROID_KEY_PASSWORD:?Define ANDROID_KEY_PASSWORD}"
zipalign -f -P 16 4 "${apks[0]}" /tmp/musicalium-aligned.apk
apksigner sign --ks /signing/release.jks --ks-key-alias "$ANDROID_KEY_ALIAS" --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD --out /out/musicalium.apk /tmp/musicalium-aligned.apk
apksigner verify --verbose --print-certs /out/musicalium.apk
cp src-tauri/Cargo.lock /out/Cargo.lock
node deploy/android/write-manifest.mjs /out/musicalium.apk /out/update.json
chown "${HOST_UID:-0}:${HOST_GID:-0}" /out/musicalium.apk /out/update.json /out/Cargo.lock
echo 'APK, manifiesto y lockfile listos en dist-apk/. No se ha publicado nada.'
