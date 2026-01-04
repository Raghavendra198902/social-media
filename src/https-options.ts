import * as fs from 'fs';
import * as path from 'path';

export function getHttpsOptions() {
  const certPath = path.join(__dirname, '..', 'certs');
  
  try {
    return {
      key: fs.readFileSync(path.join(certPath, 'key.pem')),
      cert: fs.readFileSync(path.join(certPath, 'cert.pem')),
    };
  } catch (error) {
    console.warn('⚠️  HTTPS certificates not found. Running in HTTP mode.');
    return null;
  }
}
