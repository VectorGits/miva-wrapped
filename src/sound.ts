// Sound effects are synthesised here, so they need no files. Background music comes from src/music/.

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

// ---- Background music ----
// Every audio file in src/music/ joins one shuffled playlist. With no files the music is simply off.
const tracks = Object.values(
  import.meta.glob<string>('./music/*.{mp3,ogg,m4a,wav}', { eager: true, query: '?url', import: 'default' }),
)
const MUSIC_VOLUME = 0.3
const DUCK = 0.4 // share of the music volume left while an effect plays
let player: HTMLAudioElement | null = null
let queue: string[] = []
let last = ''
let ducked = false
let held = false // set when the music should stay off until the next unlock(), such as after a failed sign-in
let duckTimer = 0
let level = 0 // 0..1 fade position, moved towards the target frame by frame
let target = 0
let fading = 0
let fadedAt = 0

function nextTrack() {
  if (!queue.length) {
    queue = [...tracks]
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[queue[i], queue[j]] = [queue[j], queue[i]]
    }
    // A reshuffle should not start with the song that just finished.
    if (queue.length > 1 && queue[queue.length - 1] === last) queue.unshift(queue.pop()!)
  }
  last = queue.pop()!
  return last
}

function fade(now: number) {
  // A frame's timestamp can be a hair older than the moment the fade was asked for, which would push the level below zero.
  const dt = Math.max(0, Math.min((now - fadedAt) / 1000, 0.1))
  fadedAt = now
  // Quick down for effects and mute, slower up so the music swells back in.
  level = level < target ? Math.min(target, level + dt * 1.5) : Math.max(target, level - dt * 6)
  if (player) player.volume = Math.min(1, Math.max(0, MUSIC_VOLUME * level))
  if (level === target) {
    fading = 0
    if (target === 0) player?.pause()
  } else fading = requestAnimationFrame(fade)
}

function syncMusic() {
  if (!player) return
  const on = !muted && !document.hidden && !held
  // Browsers stop animation frames in a hidden tab, so a fade-out would never finish and the music would play on.
  // Cut it there and then; it fades back in from silence when the tab returns.
  if (document.hidden) {
    cancelAnimationFrame(fading)
    fading = 0
    level = 0
    target = 0
    player.volume = 0
    player.pause()
    return
  }
  target = on ? (ducked ? DUCK : 1) : 0
  if (on && player.paused) player.play().catch(() => {})
  if (!fading && level !== target) {
    fadedAt = performance.now()
    fading = requestAnimationFrame(fade)
  }
}

function startMusic() {
  if (player || !tracks.length) return
  player = new Audio(nextTrack())
  player.volume = 0
  player.loop = tracks.length === 1
  player.addEventListener('ended', () => {
    player!.src = nextTrack()
    player!.play().catch(() => {})
  })
  document.addEventListener('visibilitychange', syncMusic)
  addEventListener('pagehide', () => player?.pause())
}

/** Lowers the music for a moment so an effect stays clear. */
function duck() {
  if (!player || muted) return
  ducked = true
  clearTimeout(duckTimer)
  duckTimer = window.setTimeout(() => {
    ducked = false
    syncMusic()
  }, 500)
  syncMusic()
}

export const isMuted = () => muted
export function setMuted(value: boolean) {
  muted = value
  try {
    localStorage.setItem(KEY, value ? '1' : '0')
  } catch {
    // Not remembered, still applied.
  }
  syncMusic()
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

/**
 * Browsers only allow sound after a tap or key press. With `music` false the tap still unlocks everything, but the
 * music stays off until the next unlock(): the player is started silently and paused so that, on phones that only
 * let a tap start audio, it can still begin later without one.
 */
export function unlock(music = true) {
  held = !music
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
  startMusic()
  syncMusic()
  if (!music && player?.paused) {
    void player.play().then(() => {
      if (held) player?.pause()
    }, () => {})
  }
}

/** Fades the music out until the next unlock(), for when the story did not start after all. */
export function stopMusic() {
  held = true
  syncMusic()
}

/**
 * Gets the music going from the story's first slide. It plays at once if the viewer has already tapped
 * (the sign-in button counts); otherwise the browser refuses, so the first tap or key press anywhere retries.
 */
export function armMusic() {
  unlock()
  const events = ['pointerdown', 'keydown'] as const
  const retry = () => unlock()
  events.forEach((e) => addEventListener(e, retry, true))
  return () => events.forEach((e) => removeEventListener(e, retry, true))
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
  // The drum thump clashed with the music, so a slam is now only the vibration (see BUZZ).
  slam: () => {},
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
  if (!muted && audio?.state === 'running') {
    PLAY[name](audio)
    if (name !== 'tick' && name !== 'slam') duck()
  }
}
