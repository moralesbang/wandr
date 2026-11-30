import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

// Why: SPEC-auth-screens D10, DEC-E2E-009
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
