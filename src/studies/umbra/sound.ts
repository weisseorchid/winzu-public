/** Generative eclipse tone. Created only after a user gesture. */

export interface UmbraSound {
  enable: () => Promise<void>
  disable: () => void
  setCoverage: (coverage: number) => void
  setHidden: (hidden: boolean) => void
  destroy: () => void
}

const MASTER = 0.038
const FADE = 0.9

export function createUmbraSound(): UmbraSound {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let filter: BiquadFilterNode | null = null
  let droneGain: GainNode | null = null
  let harmonicGain: GainNode | null = null
  let enabled = false
  let hidden = false
  let coverage = 0

  const ensure = () => {
    if (ctx) return ctx
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) throw new Error('UMBRA sound requires Web Audio')
    ctx = new AudioCtx()

    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1600
    filter.Q.value = 0.7
    filter.connect(master)

    droneGain = ctx.createGain()
    droneGain.gain.value = 0.9
    droneGain.connect(filter)

    harmonicGain = ctx.createGain()
    harmonicGain.gain.value = 0
    harmonicGain.connect(filter)

    const droneA = ctx.createOscillator()
    droneA.type = 'sine'
    droneA.frequency.value = 55
    droneA.connect(droneGain)
    droneA.start()

    const droneB = ctx.createOscillator()
    droneB.type = 'triangle'
    droneB.frequency.value = 82.5
    const droneBGain = ctx.createGain()
    droneBGain.gain.value = 0.28
    droneB.connect(droneBGain)
    droneBGain.connect(droneGain)
    droneB.start()

    const harmonic = ctx.createOscillator()
    harmonic.type = 'sine'
    harmonic.frequency.value = 165
    harmonic.connect(harmonicGain)
    harmonic.start()

    return ctx
  }

  const applyCoverage = (now: number) => {
    if (!ctx || !filter || !droneGain || !harmonicGain) return
    const dark = coverage * coverage
    const harmonic = Math.sin(Math.min(1, coverage) * Math.PI) * 0.22
    filter.frequency.setTargetAtTime(lerp(1600, 160, dark), now, 0.45)
    droneGain.gain.setTargetAtTime(lerp(0.9, 0.12, dark), now, 0.5)
    harmonicGain.gain.setTargetAtTime(harmonic, now, 0.55)
  }

  const syncGain = (now: number) => {
    if (!master) return
    const target = enabled && !hidden ? MASTER : 0
    master.gain.setTargetAtTime(target, now, FADE / 3)
  }

  return {
    async enable() {
      const audio = ensure()
      enabled = true
      if (audio.state === 'suspended') await audio.resume()
      const now = audio.currentTime
      applyCoverage(now)
      syncGain(now)
    },
    disable() {
      enabled = false
      if (!ctx) return
      syncGain(ctx.currentTime)
    },
    setCoverage(next) {
      coverage = Math.min(1, Math.max(0, next))
      if (!ctx || !enabled) return
      applyCoverage(ctx.currentTime)
    },
    setHidden(next) {
      hidden = next
      if (!ctx) return
      syncGain(ctx.currentTime)
      if (hidden && enabled) {
        void ctx.suspend()
        return
      }
      if (!hidden && enabled && ctx.state === 'suspended') {
        void ctx.resume()
      }
    },
    destroy() {
      enabled = false
      hidden = true
      if (!ctx) return
      const audio = ctx
      ctx = null
      master = null
      filter = null
      droneGain = null
      harmonicGain = null
      void audio.close()
    },
  }
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}
