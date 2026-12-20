import phraseDark from '../assets/phrase-dark.svg'
import phrase from '../assets/phrase.svg'
import { gsap } from 'gsap'
import { BACK, IO, T, TILE_COUNT, dot, fit, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'

const BG = '#4D1418'
const PINK = '#F6B2C1'
/** Top and height of the six rows in Figma. */
const BLOCKS = [[0, 150], [153, 112], [268, 178], [449, 124], [576, 160], [739, 105]]
/** Each "MIVA WRAPPED •" row: the Figma six at half size, stacked twice. */
const ROWS = [0, 422].flatMap((top) => BLOCKS.map(([y, h]) => [top + y / 2, h / 2]))
const width = (h: number) => (1381 * h) / 200

/** Seconds on screen, and when the exit starts. */
const DUR = 7
const OUTRO = 6
/** When the rows part for the big title, and when they close again. */
const PART = 2.1
const CLOSE = 4.3
/** When each wave of colour flips starts at the top row. */
const WAVES = [0.95, 4.85]
/** The pace of the scroll: every row crosses its own phrase in this many seconds. */
const CRUISE = 6
const land = gsap.parseEase('power3.out')

/** The wave in the edges between rows: how far it swings, how long it is, and how long one pass takes. */
const SWING = 11
const LENGTH = 420
const PERIOD = 4
/** Where the edge above row i sits at x. Neighbouring edges are out of step, so rows swell and pinch. */
function edge(i: number, x: number, t: number) {
  // The first and last edges stay flat so nothing shows above or below the rows.
  if (i === 0) return 0
  if (i === ROWS.length) return 844
  return ROWS[i][0] + SWING * Math.sin(2 * Math.PI * (x / LENGTH - t / PERIOD) + i * 1.9)
}

/** Canvas pixels per card pixel, and the width of the upright slices each row is drawn in. */
const SCALE = 2
const SLICE = 3
/** The phrase in pink and in maroon, each pre-drawn twice side by side so a slice never has to wrap. */
let sprites: HTMLCanvasElement[] = []
let loading: Promise<void> | undefined
const load = () => (loading ??= Promise.all(
  [phrase, phraseDark].map(async (src) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const sprite = document.createElement('canvas')
    sprite.height = Math.ceil(Math.max(...ROWS.map(([, h]) => h)) * SCALE)
    const one = width(sprite.height)
    sprite.width = Math.ceil(one * 2)
    const pen = sprite.getContext('2d')!
    for (const n of [0, 1]) pen.drawImage(img, n * one, 0, one, sprite.height)
    return sprite
  }),
).then((made) => {
  sprites = made
}))

function paint(canvas: HTMLCanvasElement, t: number) {
  const pen = canvas.getContext('2d')!
  pen.setTransform(SCALE, 0, 0, SCALE, 0, 0)
  pen.clearRect(0, 0, 390, 844)
  if (!sprites.length) return
  pen.fillStyle = PINK
  ROWS.forEach(([, h], i) => {
    const at = place(i, t)
    const w = width(h)
    const sprite = sprites[at.flipped ? 1 : 0]
    // Source pixels per card pixel along the phrase.
    const rate = sprite.width / 2 / w
    pen.globalAlpha = at.opacity
    // The row only covers 390px, which is off to one side while it slams in.
    const end = Math.min(390, at.row + 390)
    for (let x = Math.max(0, at.row); x < end; x += SLICE) {
      const mid = x + SLICE / 2
      const top = edge(i, mid, t) + at.y
      const height = edge(i + 1, mid, t) + at.y - top - 1.5
      const along = (((x - at.row - at.track) % w) + w) % w
      // Slices overlap by a hair so no seams show between them.
      const across = Math.min(SLICE + 0.4, end - x)
      if (at.flipped) pen.fillRect(x, top, across, height)
      pen.drawImage(sprite, along * rate, 0, across * rate, sprite.height, x, top, across, (height * 201) / 200)
    }
  })
  pen.globalAlpha = 1
}

/** Where row i is at time t. Even rows travel left, odd rows right; taller rows travel faster. */
function place(i: number, t: number) {
  const w = width(ROWS[i][1])
  const dir = i % 2 ? 1 : -1
  // It starts at seven times cruising speed and settles, then speeds up again to leave.
  const travelled = (w / CRUISE) * (t + 6 * 0.35 * (1 - Math.exp(-t / 0.35)) + 12 * Math.max(0, t - OUTRO) ** 2)
  // Each row starts at its own point in the phrase (golden-ratio steps), so letters never stack in columns.
  const along = (travelled + w * ((i * 0.618) % 1)) % w
  const ramp = (from: number) => IO(gsap.utils.clamp(0, 1, (t - from) / 0.4))
  const parted = ramp(PART) - ramp(CLOSE)
  return {
    track: dir < 0 ? -along : along - w,
    // The slam: in from the side it is travelling away from, one row after another.
    row: -dir * 390 * (1 - land(gsap.utils.clamp(0, 1, (t - 0.1 - i * 0.035) / 0.25))),
    // Top half up, bottom half down, dimmed, to clear the middle for the title.
    y: (i < ROWS.length / 2 ? -130 : 130) * parted,
    opacity: 1 - 0.75 * parted,
    flipped: WAVES.some((from) => t >= from + i * 0.055 && t < from + i * 0.055 + 0.16),
  }
}

// The last six tiles sit behind the rows as invisible slabs. They turn solid as they fly into the next card.
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => {
  const row = BLOCKS[i - (TILE_COUNT - BLOCKS.length)]
  return row ? { x: 0, y: row[0], w: 390, h: row[1], c: PINK, o: 0 } : dot(40 + (i * 97) % 320, BLOCKS[i % 6][0] + BLOCKS[i % 6][1] / 2, PINK)
})

export const intro: Omit<Scene, 'slot'> = {
  id: 'intro', dur: DUR, rest: 1.9, outro: OUTRO, bg: BG, fg: PINK, label: 'Miva Wrapped', tiles,
  Front: () => (
    <>
      <canvas className="a rows" width={390 * SCALE} height={844 * SCALE} style={{ left: 0, top: 0, width: 390, height: 844 }} />
      {['MIVA', 'WRAPPED'].map((word, i) => (
        <T key={word} f="anton" s={fit('Anton', 'WRAPPED', 130, 350)} y={292 + i * 128} c={PINK} lh={1} k="hero">{word}</T>
      ))}
    </>
  ),
  build({ $, tiles: all, tl }) {
    const canvas = $('.rows')[0] as HTMLCanvasElement
    // One clock drives every row, so any moment can be jumped to (stills, share images).
    const clock = { t: 0 }
    const draw = () => paint(canvas, clock.t)
    draw()
    // On a first visit the artwork may still be loading.
    void load().then(draw)
    // The title punches in word by word, holds, then blows past the viewer as the rows close.
    tl.fromTo($('.hero'), { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.45, ease: BACK, stagger: 0.18 }, PART + 0.15)
    tl.to($('.hero'), { opacity: 0, scale: 1.35, duration: 0.3, ease: 'power2.in' }, CLOSE - 0.1)
    tl.call(sfx, ['pop'], PART + 0.3)
    tl.to(clock, { t: DUR, duration: DUR, ease: 'none', onUpdate: draw }, 0)
    // Leaving: the slabs swell out of the rows until the screen is solid, then fly into the next card.
    all.slice(-BLOCKS.length).forEach((slab, i) => {
      tl.fromTo(slab, { opacity: 1, scaleY: 0 }, { opacity: 1, scaleY: 1.05, duration: 0.4, ease: 'power3.in', immediateRender: false }, 6.4 + i * 0.03)
    })
  },
}
