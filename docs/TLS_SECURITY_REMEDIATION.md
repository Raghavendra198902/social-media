# TLS security and deployment gate

A previously tracked private key was removed from the latest branch. Treat that key as compromised; it remains in earlier Git history and may have been copied. If used anywhere, replace the key and certificate immediately, revoke any affected certificate where supported, and review access logs. Do not reuse it. No certificate revocation or provider-side rotation has been performed by this source change.

- Local development: run `sh scripts/generate-local-tls.sh` to create a new short-lived self-signed localhost certificate. Do not use it publicly.
- Production: set TLS_KEY_PATH and TLS_CERT_PATH to secure, provisioned files, or use TLS_TERMINATED_AT_PROXY=true only behind a correctly configured reverse proxy with a valid trusted certificate. Do not expose the backend HTTP listener directly.
- Private keys and local environment files must never be committed. Keep secrets in the deployment environment.
- This change deliberately skips automatic deployment. Validate local HTTPS, production fail-closed behavior, proxy TLS, access controls, and secret rotation before enabling deployment.

No real social-media account access or automated publishing is needed for the demo.
