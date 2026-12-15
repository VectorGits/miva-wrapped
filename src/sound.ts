// All sound effects are synthesised here, so there are no audio files to load or license.

export type Sound = 'slide' | 'tick' | 'pop' | 'slam' | 'right' | 'wrong' | 'happy'

const KEY = 'miva-wrapped-muted'
let muted = false
try {
  muted = localStorage.getItem(KEY) === '1'
} catch {
  // Storage can be blocked; sound then just starts unmuted.
}
let quiet = false
let audio: AudioContext | null = null
let out: GainNode
let room: ConvolverNode
let noise: AudioBuffer

export const isMuted = () => muted
export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(KEY, value ? '1' : '0')
  } catch {
    // Not remembered, still applied.
  }
}

/** Runs fn without any sound or vibration, for jumping a timeline to a later time. */
export function silently(fn: () => void) {
  quiet = true
  try {
    fn()
  } finally {
    quiet = false
  }
}

/** Browsers only allow sound after a tap or key press. */
export function unlock() {
  if (!audio) {
    audio = new AudioContext()
    out = audio.createGain()
    out.gain.value = 0.5
    out.connect(audio.destination)
    const len = audio.sampleRate
    noise = audio.createBuffer(1, len, audio.sampleRate)
    const tail = audio.createBuffer(2, len, audio.sampleRate)
    for (let i = 0; i < len; i++) {
      noise.getChannelData(0)[i] = Math.random() * 2 - 1
      const fade = (1 - i / len) ** 3
      tail.getChannelData(0)[i] = (Math.random() * 2 - 1) * fade
      tail.getChannelData(1)[i] = (Math.random() * 2 - 1) * fade
    }
    room = audio.createConvolver()
    room.buffer = tail
    const wet = audio.createGain()
    wet.gain.value = 0.35
    room.connect(wet).connect(out)
  }
  if (audio.state === 'suspended') void audio.resume()
}

function envelope(a: AudioContext, at: number, dur: number, peak: number, reverb: boolean) {
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(peak, at + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  g.connect(out)
  if (reverb) g.connect(room)
  return g
}

function tone(a: AudioContext, type: OscillatorType, from: number, to: number, delay: number, dur: number, peak: number, reverb = false) {
  const at = a.currentTime + delay
  const o = a.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(from, at)
  o.frequency.exponentialRampToValueAtTime(to, at + dur)
  o.connect(envelope(a, at, dur, peak, reverb))
  o.start(at)
  o.stop(at + dur)
}

function hiss(a: AudioContext, from: number, to: number, dur: number, peak: number, reverb = false) {
  const at = a.currentTime
  const src = a.createBufferSource()
  src.buffer = noise
  const band = a.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 1.2
  band.frequency.setValueAtTime(from, at)
  band.frequency.exponentialRampToValueAtTime(to, at + dur)
  src.connect(band).connect(envelope(a, at, dur, peak, reverb))
  src.start(at)
  src.stop(at + dur)
}

const PLAY: Record<Sound, (a: AudioContext) => void> = {
  slide: (a) => hiss(a, 500, 2600, 0.32, 0.5),
  tick: (a) => tone(a, 'square', 1900, 1200, 0, 0.025, 0.07),
  pop: (a) => tone(a, 'sine', 320, 760, 0, 0.12, 0.35),
  slam: (a) => {
    tone(a, 'sine', 150, 42, 0, 0.4, 0.9, true)
    hiss(a, 1800, 300, 0.12, 0.6, true)
  },
  right: (a) => [659, 988].forEach((f, i) => tone(a, 'triangle', f, f, i * 0.09, 0.28, 0.4, true)),
  wrong: (a) => [196, 147].forEach((f, i) => tone(a, 'sawtooth', f, f * 0.94, i * 0.13, 0.2, 0.16)),
  happy: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, 'triangle', f, f, i * 0.08, 0.4, 0.35, true)),
}

const BUZZ: Partial<Record<Sound, number[]>> = { slam: [30], right: [12, 50, 24], wrong: [40, 40, 40], happy: [12, 40, 12, 40, 30] }

export function sfx(name: Sound) {
  if (quiet || document.hidden) return
  const buzz = BUZZ[name]
  // Vibrating before the first tap only logs a browser warning.
  if (buzz && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(buzz)
  if (!muted && audio?.state === 'running') PLAY[name](audio)
}
