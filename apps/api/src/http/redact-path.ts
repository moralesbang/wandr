// Why: API-014, DEC-API-007
const TOKEN_PATHS = [/^(\/+s\/+)[^/]+/i, /^(\/+api\/+shared\/+)[^/]+/i]

export const redactPath = (path: string) =>
  TOKEN_PATHS.reduce((redacted, pattern) => redacted.replace(pattern, '$1[redacted]'), path)
