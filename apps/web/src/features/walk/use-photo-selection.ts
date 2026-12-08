import { useCallback, useEffect, useRef, useState } from 'react'
import type { PhotoSelection } from './photo-selection.types'
import { preparePhoto } from './prepare-photo.effects'

export const usePhotoSelection = () => {
  const [selection, setSelection] = useState<PhotoSelection>({ kind: 'empty' })
  const preparing = useRef(false)
  const preview = useRef<string | null>(null)
  const mounted = useRef(false)

  const releasePreview = useCallback(() => {
    if (preview.current) URL.revokeObjectURL(preview.current)
    preview.current = null
  }, [])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      releasePreview()
    }
  }, [releasePreview])

  const pick = async (file: File) => {
    if (preparing.current) return null
    preparing.current = true
    releasePreview()
    setSelection({ kind: 'preparing' })
    const prepared = await preparePhoto(file)
    preparing.current = false
    if (!mounted.current) return null
    if (prepared.kind === 'invalid') {
      setSelection(prepared)
      return null
    }
    const url = URL.createObjectURL(prepared.file)
    preview.current = url
    setSelection({ ...prepared, url })
    return prepared.file
  }

  const clear = () => {
    releasePreview()
    setSelection({ kind: 'empty' })
  }

  return { selection, pick, clear }
}
