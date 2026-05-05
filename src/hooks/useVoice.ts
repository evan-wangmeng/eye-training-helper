'use client'
import { useCallback, useEffect, useRef } from 'react'

export function useVoice(enabled: boolean, rate = 0.9) {
  const synthRef = useRef<SpeechSynthesis | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') synthRef.current = window.speechSynthesis
    return () => { synthRef.current?.cancel() }
  }, [])

  const speak = useCallback((text: string, interrupt = false) => {
    if (!enabled || !synthRef.current) return
    if (interrupt) synthRef.current.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    u.rate = rate
    u.pitch = 1.0
    u.volume = 1.0
    synthRef.current.speak(u)
  }, [enabled, rate])

  const stop = useCallback(() => { synthRef.current?.cancel() }, [])

  return { speak, stop }
}
