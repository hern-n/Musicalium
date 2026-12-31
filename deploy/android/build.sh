#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$root"
[[ -r secrets/android/release.jks ]] || { echo 'Crea primero la clave de firma en secrets/android/release.jks; consulta deploy/README.md.' >&2; exit 1; }
[[ -r secrets/android/signing.env ]] || { echo 'Falta secrets/android/signing.env.' >&2; exit 1; }
mkdir -p dist-apk
docker build -t musicalium-android:local -f deploy/android/Dockerfile .
docker run --rm --env-file secrets/android/signing.env -e HOST_UID="$(id -u)" -e HOST_GID="$(id -g)" \
  -v "$root:/project:ro" -v "$root/dist-apk:/out" -v "$root/secrets/android:/signing:ro" musicalium-android:local
