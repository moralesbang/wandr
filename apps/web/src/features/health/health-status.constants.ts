import type { HealthStatusProps } from './health-status.types'

export const ROWS = [
  { name: 'API', status: () => 'up' as const },
  { name: 'Database', status: (checks: HealthStatusProps['checks']) => checks.database },
  { name: 'Photo storage', status: (checks: HealthStatusProps['checks']) => checks.bucket },
]
