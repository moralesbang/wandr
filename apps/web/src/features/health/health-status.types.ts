import type { CheckStatus } from '@wandr/contract'

export type HealthStatusProps = {
  checks: { database: CheckStatus; bucket: CheckStatus }
}
