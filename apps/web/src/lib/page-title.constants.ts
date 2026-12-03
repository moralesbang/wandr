import { createContext } from 'react'

export const SITE = 'Wandr'

export const OverrideContext = createContext<(title: string | null) => void>(() => {})
