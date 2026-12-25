import * as fs from 'fs';
import * as path from 'path';

export function getHttpsOptions() {
  // A production reverse proxy is allowed only when explicitly configured.
  // Configure and verify trusted TLS at that proxy before accepting public traffic.
  if (process.env.TLS_TERMINATED_AT_PROXY === 'true') {
    return null;
  }

  const certPath = path.join(__dirname, '..', 'certs');
  const keyPath = process.env.TLS_KEY_PATH || path.join(certPath, 'key.pem');
  const certificatePath = process.env.TLS_CERT_PATH || path.join(certPath, 'cert.pem');
  try {
    return {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certificatePath),
    };
  } catch {
    if (process.env.NODE_ENV === 'production' || process.env.TLS_KEY_PATH || process.env.TLS_CERT_PATH) {
      throw new Error('TLS material is unavailable. Configure new key/certificate paths or explicitly enable a verified TLS-terminating reverse proxy.');
    }
    console.warn('Local development only: TLS material unavailable; HTTP mode.');
    return null;
  }
}
