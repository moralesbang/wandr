// Why: DEC-WEB-016
let lastId = 0
export const newId = () => `local-${++lastId}`
