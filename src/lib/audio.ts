/** Tiny WebAudio toolkit: plucked swara tones, a tanpura-style drone, and tala clicks. */

let ctx: AudioContext | null = null
let master: GainNode | null = null

export function getAudio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.9
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 4
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return { ctx, out: master! }
}

/** A warm, veena-ish plucked note: a few harmonics with a soft attack and exponential decay. */
export function playTone(freq: number, when = 0, dur = 0.55, gain = 0.28): void {
  const a = getAudio()
  if (!a) return
  const t0 = a.ctx.currentTime + when
  const env = a.ctx.createGain()
  env.gain.setValueAtTime(0.0001, t0)
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.018)
  env.gain.exponentialRampToValueAtTime(gain * 0.45, t0 + dur * 0.4)
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.25)
  const lp = a.ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(Math.min(freq * 7, 9000), t0)
  lp.frequency.exponentialRampToValueAtTime(Math.max(freq * 2.2, 400), t0 + dur)
  env.connect(lp).connect(a.out)
  const partials: [number, number, OscillatorType][] = [
    [1, 1, 'triangle'],
    [2, 0.32, 'sine'],
    [3, 0.16, 'sine'],
    [4, 0.07, 'sine'],
  ]
  for (const [mult, amp, type] of partials) {
    const o = a.ctx.createOscillator()
    const g = a.ctx.createGain()
    o.type = type
    o.frequency.value = freq * mult
    g.gain.value = amp
    o.connect(g).connect(env)
    o.start(t0)
    o.stop(t0 + dur + 0.3)
  }
}

export function playClick(kind: 'accent' | 'beat' | 'soft' = 'beat', when = 0): void {
  const a = getAudio()
  if (!a) return
  const t0 = a.ctx.currentTime + when
  const o = a.ctx.createOscillator()
  const g = a.ctx.createGain()
  const f = kind === 'accent' ? 1320 : kind === 'beat' ? 880 : 520
  const v = kind === 'accent' ? 0.5 : kind === 'beat' ? 0.32 : 0.14
  o.type = 'sine'
  o.frequency.setValueAtTime(f, t0)
  o.frequency.exponentialRampToValueAtTime(f * 0.5, t0 + 0.06)
  g.gain.setValueAtTime(v, t0)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09)
  o.connect(g).connect(a.out)
  o.start(t0)
  o.stop(t0 + 0.12)
}

/** Tanpura-like drone: Pa, upper Sa, upper Sa, lower Sa plucked in a slow cycle with a rich buzzing (jivari-like) spectrum. */
export class Tanpura {
  private timer: number | null = null
  private bus: GainNode | null = null
  private step = 0
  sa = 146.83
  usesMa = false

  get running() {
    return this.timer != null
  }

  start(sa: number) {
    const a = getAudio()
    if (!a) return
    this.sa = sa
    if (this.running) return
    this.bus = a.ctx.createGain()
    this.bus.gain.value = 0.0001
    this.bus.gain.exponentialRampToValueAtTime(0.5, a.ctx.currentTime + 0.6)
    this.bus.connect(a.out)
    this.step = 0
    const tick = () => {
      this.pluck()
      this.step = (this.step + 1) % 4
    }
    tick()
    this.timer = window.setInterval(tick, 780)
  }

  setSa(sa: number) {
    this.sa = sa
  }

  stop() {
    if (this.timer != null) window.clearInterval(this.timer)
    this.timer = null
    const a = getAudio()
    const bus = this.bus
    this.bus = null
    if (a && bus) {
      bus.gain.cancelScheduledValues(a.ctx.currentTime)
      bus.gain.setTargetAtTime(0.0001, a.ctx.currentTime, 0.25)
      window.setTimeout(() => bus.disconnect(), 1500)
    }
  }

  private pluck() {
    const a = getAudio()
    if (!a || !this.bus) return
    const ratios = [this.usesMa ? 4 / 3 : 3 / 2, 2, 2, 1]
    const f = this.sa * ratios[this.step]
    const t0 = a.ctx.currentTime
    const env = a.ctx.createGain()
    env.gain.setValueAtTime(0.0001, t0)
    env.gain.exponentialRampToValueAtTime(0.22, t0 + 0.05)
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.4)
    const lp = a.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(5200, t0)
    lp.frequency.exponentialRampToValueAtTime(1100, t0 + 3)
    env.connect(lp).connect(this.bus)
    for (let h = 1; h <= 9; h++) {
      const o = a.ctx.createOscillator()
      const g = a.ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f * h * (1 + (h - 1) * 0.0004)
      // jivari: upper partials bloom slightly after the pluck
      const amp = (h === 1 ? 0.55 : 1 / h) * (h > 3 ? 0.9 : 1)
      g.gain.setValueAtTime(amp * (h > 2 ? 0.3 : 1), t0)
      g.gain.linearRampToValueAtTime(amp, t0 + 0.25 + h * 0.03)
      o.connect(g).connect(env)
      o.start(t0)
      o.stop(t0 + 3.6)
    }
  }
}

export const tanpura = new Tanpura()
