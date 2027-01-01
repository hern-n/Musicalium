#!/usr/bin/env bash
set -euo pipefail
mkdir -p /work/source /out
# El checkout del anfitrión se monta en solo lectura; Gradle y Cargo viven aquí.
tar -C /project --exclude='./.git' --exclude='./node_modules' --exclude='./dist' --exclude='./dist-apk' --exclude='./src-tauri/target' --exclude='./src-tauri/gen' --exclude='./secrets' --exclude='./.env' --exclude='./.env.local' -cf - . | tar -C /work/source -xf -
cd /work/source
cp -a /opt/deps/node_modules .
if [[ ! -f src-tauri/Cargo.lock ]]; then
  (cd src-tauri && CARGO_RESOLVER_INCOMPATIBLE_RUST_VERSIONS=fallback cargo generate-lockfile)
fi
./node_modules/.bin/tauri icon public/logo.png --ios-color '#F7F6F2'
./node_modules/.bin/tauri android init --ci --skip-targets-install
# La plantilla puede anticipar una plataforma aún no disponible; se usa el SDK instalado.
sed -i -E 's/(compileSdk[[:space:]]*=[[:space:]]*)[0-9]+/\136/' src-tauri/gen/android/app/build.gradle.kts
python3 deploy/android/prepare-native.py
./node_modules/.bin/tauri android build --ci --apk --target aarch64 armv7
mapfile -t apks < <(find src-tauri/gen/android/app/build/outputs/apk -type f -name '*release*.apk')
[[ ${#apks[@]} -eq 1 ]] || { echo "Esperaba exactamente un APK de release, encontré ${#apks[@]}" >&2; exit 1; }
[[ -r /signing/release.jks ]] || { echo "Falta la clave de firma /signing/release.jks." >&2; exit 1; }
: "${ANDROID_KEY_ALIAS:?Define ANDROID_KEY_ALIAS}"
: "${ANDROID_KEYSTORE_PASSWORD:?Define ANDROID_KEYSTORE_PASSWORD}"
: "${ANDROID_KEY_PASSWORD:?Define ANDROID_KEY_PASSWORD}"
version=$(node -p "require('./package.json').version")
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Versión inválida.' >&2; exit 1; }
apk_name="Musicalium-${version}.apk"
zipalign -f -P 16 4 "${apks[0]}" /tmp/musicalium-aligned.apk
apksigner sign --v4-signing-enabled false --ks /signing/release.jks --ks-key-alias "$ANDROID_KEY_ALIAS" --ks-pass env:ANDROID_KEYSTORE_PASSWORD --key-pass env:ANDROID_KEY_PASSWORD --out "/tmp/$apk_name" /tmp/musicalium-aligned.apk
apksigner verify --verbose --print-certs "/tmp/$apk_name"
node deploy/android/write-manifest.mjs "/tmp/$apk_name" /tmp/update.json
cp "/tmp/$apk_name" "/out/$apk_name"
cp /tmp/update.json /out/update.json
cp src-tauri/Cargo.lock /out/Cargo.lock
chown "${HOST_UID:-0}:${HOST_GID:-0}" "/out/$apk_name" /out/update.json /out/Cargo.lock
find /out -maxdepth 1 -type f \( -iname '*.apk' ! -name "$apk_name" -o -name '*.idsig' \) -delete
echo 'APK, manifiesto y lockfile listos en dist-apk/. No se ha publicado nada.'
