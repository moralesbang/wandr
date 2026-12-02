const pad = (value: number) => String(value).padStart(2, '0')

// Why: SPEC-walk-screen D3
export const todayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
