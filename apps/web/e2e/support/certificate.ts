import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// A throwaway self-signed certificate for localhost, so the end-to-end run is served over
// HTTPS. WebKit on Linux drops a Secure cookie set over http://localhost, and the session
// cookie stays Secure everywhere (spec D10). Run by the web server command, before the API
// starts: Playwright starts its web server before any global setup.
const folder = join(import.meta.dirname, '..', '..', '.certs')
const cert = join(folder, 'localhost.pem')
const key = join(folder, 'localhost-key.pem')

if (!existsSync(cert) || !existsSync(key)) {
  mkdirSync(folder, { recursive: true })
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '30',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=DNS:localhost',
      '-keyout',
      key,
      '-out',
      cert,
    ],
    { stdio: 'ignore' },
  )
}
