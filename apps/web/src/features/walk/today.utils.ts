const pad = (value: number) => String(value).padStart(2, '0')

// Why: DEC-WEB-045
export const todayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
