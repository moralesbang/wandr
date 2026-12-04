import { bucket, defineRailway, github, postgres, project, ref, service } from 'railway/iac'

export const partial = 'wandr'

export default defineRailway(() => {
  const db = postgres('Postgres')
  const photos = bucket('contained-chest-PiH6', { region: 'sjc' })

  const wandr = service('wandr', {
    source: github('moralesbang/wandr', { branch: 'main', checkSuites: true }),
    build: { buildEnvironment: 'V3', builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
    preDeploy: 'bun src/db/migrate.ts',
    healthcheck: '/api/health',
    healthcheckTimeout: 60,
    replicas: { 'us-west2': 1 },
    domains: ['wandr-journal.up.railway.app'],
    env: {
      DATABASE_URL: ref(db, 'DATABASE_URL'),
      S3_ENDPOINT: ref(photos, 'ENDPOINT'),
      S3_REGION: ref(photos, 'REGION'),
      S3_BUCKET: ref(photos, 'BUCKET'),
      S3_ACCESS_KEY_ID: ref(photos, 'ACCESS_KEY_ID'),
      S3_SECRET_ACCESS_KEY: ref(photos, 'SECRET_ACCESS_KEY'),
    },
  })

  const landing = service('landing', {
    source: github('moralesbang/wandr', { branch: 'main', checkSuites: true }),
    build: {
      buildEnvironment: 'V3',
      builder: 'DOCKERFILE',
      dockerfilePath: 'apps/landing/Dockerfile',
      watchPatterns: ['apps/landing/**'],
    },
    healthcheck: '/',
    replicas: { 'us-west2': 1 },
    domains: ['wandr.up.railway.app'],
  })

  return project('wandr', {
    variables: { managed: true },
    resources: [db, photos, wandr, landing],
  })
})
