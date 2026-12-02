'use client'

import { useCallback, useState } from 'react'

export function useNativeShare() {
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const shareStory = useCallback(async (title: string, text: string, url: string) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title, text, url })
        setStatusMessage('Shared to your device share sheet!')
        return
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(`${text} — ${url}`)
        setStatusMessage('Story link copied for Instagram / WhatsApp Status!')
        return
      }
      setStatusMessage('Ready to download and post!')
    } catch {
      setStatusMessage('Share cancelled.')
    }
  }, [])

  return { shareStory, statusMessage, clearStatus: () => setStatusMessage(null) }
}
