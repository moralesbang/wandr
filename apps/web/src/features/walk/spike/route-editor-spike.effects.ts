// IDs only need to be unique on this page. Not crypto.randomUUID(): it exists only in secure
// contexts, and a phone reaches the dev server over plain http on the local network.
let lastId = 0
export const newId = () => `local-${++lastId}`
