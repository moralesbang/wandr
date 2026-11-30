import { createContext } from 'react'

export const SITE = 'Wandr'

// How a fallback screen replaces the route's title while it's on screen, and clears it after.
export const OverrideContext = createContext<(title: string | null) => void>(() => {})
