import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import type { CSSProperties, FC, ReactNode } from 'react'
import { sfx } from './sound'
import type { WrappedStats } from './stats'

gsap.registerPlugin(CustomEase)

export const W = 390
export const H = 844

// Figma's easing curves, from MOTION_NOTES.
export const OUT = CustomEase.create('out', '.22,1,.36,1')
export const BACK = CustomEase.create('back', '.34,1.56,.64,1')
export const IO = CustomEase.create('io', '.65,0,.35,1')
export const ROLL = CustomEase.create('roll', '.3,0,.2,1')

/** Every card describes the same 19 tiles, so any card can morph into any other. */
export const TILE_COUNT = 19
/** Tiles have landed by this time in a card's timeline. */
export const LANDED = 1.1

export interface Tile {
  x: number
  y: number
  w: number
  h: number
  c: string
  r?: number
  o?: number
  rot?: number
}

/** A tile that is not used by a card waits here, invisible. */
export const dot = (x: number, y: number, c: string): Tile => ({ x: x - 4, y: y - 4, w: 8, h: 8, r: 4, c, o: 0 })

export const fillTiles = (used: Tile[], rest: (i: number) => Tile): Tile[] =>
  Array.from({ length: TILE_COUNT }, (_, i) => used[i] ?? rest(i))

export const tileVars = (t: Tile): gsap.TweenVars => ({
  x: t.x, y: t.y, width: t.w, height: t.h, backgroundColor: t.c,
  borderRadius: t.r ?? 0, opacity: t.o ?? 1, rotation: t.rot ?? 0, scale: 1,
})

export interface SceneProps {
  stats: WrappedStats
  guess: number | null
  /** Leave the quiz with an answer, or null for a skip. */
  answer: (guess: number | null) => void
  share: () => void
  copyLink: () => void
  restart: () => void
}

export interface Ctx {
  $: (selector: string) => HTMLElement[]
  tiles: HTMLElement[]
  tl: gsap.core.Timeline
  /** Hard-cut the background and progress colour (used by the persona reel). */
  colors: (bg: string, fg: string) => void
}

export interface Scene {
  id: string
  /** Cards with the same slot share one progress segment. */
  slot: number
  /** Seconds on screen. A quiz waits for an answer instead. */
  dur: number
  quiz?: boolean
  /** Time in the timeline where everything is in place: used for reduced motion and for share images. */
  rest: number
  /** Time where the card starts leaving. A share taken after it shows the card at rest. */
  outro?: number
  bg: string
  fg: string
  label: string
  tiles: Tile[]
  Back?: FC<SceneProps>
  Front: FC<SceneProps>
  build: (ctx: Ctx) => void
}

export const FONTS = {
  anton: "'Anton'",
  sans: "'Instrument Sans Variable'",
  brico: "'Bricolage Grotesque Variable'",
  choko: "'Chokokutai'",
  shrik: "'Shrikhand'",
  anta: "'Anta'",
  bagel: "'Bagel Fat One'",
  alegreya: "'Alegreya Sans'",
  familjen: "'Familjen Grotesk'",
  shoulders: "'Big Shoulders Display'",
  fredoka: "'Fredoka'",
}

/** The Figma entrances: fade in while sliding from an offset. */
export function rise(tl: gsap.core.Timeline, el: gsap.TweenTarget, at: number, from: gsap.TweenVars = { y: 28 }, duration = 0.45) {
  tl.fromTo(el, { opacity: 0, ...from }, { opacity: 1, x: 0, y: 0, duration, ease: OUT }, at)
}

/** Fade in fast while springing to full size. */
export function pop(tl: gsap.core.Timeline, el: gsap.TweenTarget, at: number, from = 1.5) {
  tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: OUT }, at)
  tl.fromTo(el, { scale: from }, { scale: 1, duration: 0.55, ease: BACK }, at)
}

/** A card's full-screen background pattern from Figma. */
export const Texture = ({ src }: { src: string }) => <img className="texture" src={src} alt="" style={{ left: 0, top: 0 }} />

interface TextProps {
  f: keyof typeof FONTS
  s: number
  y: number
  x?: number
  c: string
  k?: string
  w?: number
  lh?: number | string
  style?: CSSProperties
  children: ReactNode
}

/** Absolutely placed text. Without x it is centred on the card. */
export function T({ f, s, y, x, c, k, w, lh, style, children }: TextProps) {
  return (
    <div
      className={'t ' + (k ?? '')}
      style={{
        top: y, left: x ?? 0, width: x === undefined ? W : undefined, textAlign: x === undefined ? 'center' : 'left',
        fontFamily: FONTS[f], fontSize: s, fontWeight: w, lineHeight: lh ?? 'normal', color: c, ...style,
      }}
    >
      {children}
    </div>
  )
}

let pen: CanvasRenderingContext2D | null = null
/** The font size that keeps text within max px, for copy that changes with the data. */
export function fit(family: string, text: string, size: number, max: number) {
  pen ??= document.createElement('canvas').getContext('2d')!
  pen.font = `${size}px '${family}'`
  return Math.min(size, (size * max) / pen.measureText(text).width)
}

/** Plays a tick each time an eased value passes a whole number, at most one every 50 ms. */
export function ticks(tl: gsap.core.Timeline, at: number, dur: number, ease: (p: number) => number, count: number) {
  let last = 0
  for (let t = 0; t < dur; t += 0.05) {
    const n = Math.floor(ease(t / dur) * count)
    if (n !== last) tl.call(sfx, ['tick'], at + t)
    last = n
  }
}

/** Seamless marquee. The track holds its content twice. dir -1 moves left. */
export function marquee(tl: gsap.core.Timeline, el: HTMLElement, pxPerSecond: number, dir: 1 | -1, at = 0) {
  const half = el.scrollWidth / 2
  tl.fromTo(el, { x: dir < 0 ? 0 : -half }, { x: dir < 0 ? -half : 0, duration: half / pxPerSecond, ease: 'none', repeat: -1 }, at)
}

export function Band({ text, k, bg, c, style }: { text: string; k: string; bg: string; c: string; style: CSSProperties }) {
  return (
    <div className={'band ' + k} style={{ background: bg, ...style }}>
      <div className={'track ' + k + '-track'} style={{ color: c }}>
        <span>{text}</span>
        <span>{text}</span>
      </div>
    </div>
  )
}
