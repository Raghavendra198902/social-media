#!/usr/bin/env sh
# Generate a NEW self-signed certificate for local development only.
# Never use this certificate for public production traffic.
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir -p certs
if [ -e certs/key.pem ] || [ -e certs/cert.pem ]; then
  echo "Existing TLS material found. Refusing to overwrite it. Move it to a secure location or rotate it deliberately." >&2
  exit 1
fi
openssl req -x509 -newkey rsa:3072 -sha256 -days 30 -nodes \
  -keyout certs/key.pem -out certs/cert.pem -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
chmod 600 certs/key.pem
echo "Local development TLS material generated; do not commit or reuse it for production."
