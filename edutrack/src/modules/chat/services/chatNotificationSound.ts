let sharedAudioContext: AudioContext | null = null

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx()
  }
  return sharedAudioContext
}

/**
 * Plays a gentle two-note chime via the Web Audio API without requiring external media assets.
 */
export const playChatNotificationSound = (): void => {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined)
    }

    const now = ctx.currentTime
    const playTone = (frequency: number, startOffset: number, duration: number) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, now + startOffset)
      gain.gain.setValueAtTime(0.0001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.09, now + startOffset + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration)
      oscillator.connect(gain)
      gain.connect(ctx.destination)
      oscillator.start(now + startOffset)
      oscillator.stop(now + startOffset + duration)
    }

    playTone(784, 0, 0.14)
    playTone(1046.5, 0.09, 0.2)
  } catch {
    // Ignore autoplay or Web Audio restrictions cleanly.
  }
}
