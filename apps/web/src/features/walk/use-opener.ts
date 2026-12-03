import { useState } from 'react'

export const useOpener = () => {
  const [opener] = useState(() => document.activeElement)
  return () => {
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
  }
}
