let audioContext = null
let desbloqueado = false

const initAudioContext = () => {
  if (!audioContext) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext
      audioContext = new AC()
    } catch (e) {}
  }
  return audioContext
}

export const desbloquearAudio = () => {
  if (desbloqueado) return
  const ctx = initAudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    gain.gain.value = 0
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.001)
    desbloqueado = true
  } catch (e) {}
}

// Som genérico de notificação (2 notas)
export const playNotificationSound = () => {
  try {
    const ctx = initAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()

    const tocar = (freq, dur, delay = 0) => {
      setTimeout(() => {
        try {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.value = freq
          osc.type = 'sine'
          gain.gain.setValueAtTime(0, ctx.currentTime)
          gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.01)
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur)
          osc.start(ctx.currentTime)
          osc.stop(ctx.currentTime + dur)
        } catch (e) {}
      }, delay)
    }

    tocar(600, 0.15, 0)
    tocar(800, 0.15, 150)
  } catch (e) {}
}

// Som de beep (scanner)
export const playBeepSound = () => {
  try {
    const ctx = initAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 1000
    osc.type = 'sine'
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.1)
  } catch (e) {}
}

// Som de sucesso (3 notas crescentes - Dó, Mi, Sol)
export const playSuccessSound = () => {
  try {
    const ctx = initAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()

    const tocar = (freq, dur, delay = 0) => {
      setTimeout(() => {
        try {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.value = freq
          osc.type = 'sine'
          gain.gain.setValueAtTime(0, ctx.currentTime)
          gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + 0.01)
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur)
          osc.start(ctx.currentTime)
          osc.stop(ctx.currentTime + dur)
        } catch (e) {}
      }, delay)
    }

    tocar(523, 0.15, 0)    // Dó
    tocar(659, 0.15, 150)  // Mi
    tocar(784, 0.3, 300)   // Sol
  } catch (e) {}
}

// Som de erro (grave e curto)
export const playErrorSound = () => {
  try {
    const ctx = initAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') ctx.resume()

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.frequency.value = 200
    osc.type = 'sawtooth'
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  } catch (e) {}
}