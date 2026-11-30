export const place = (index: number | null, total: number) =>
  index === null ? 'Not set' : `Point ${index + 1} of ${total}`
