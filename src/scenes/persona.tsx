import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { BACK, H, IO, LANDED, OUT, T, TILE_COUNT, ticks, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { PERSONAS, type WrappedStats } from '../stats'

const STEP = 350
const CENTRE = 422
const SPIN = CustomEase.create('spin', '.3,.14,.18,1')
const mod = (a: number, b: number) => ((a % b) + b) % b

// Bubbles straighten out into ticks on the dial. The real dial takes over when they land.
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => {
  const row = Math.floor(i / 2) * 2 + 1
  const long = row % 5 === 0
  return { x: i % 2 ? (long ? 374 : 382) : 0, y: row * 35, w: long ? 16 : 8, h: 3, c: PERSONAS[0].fg }
})

const tick = (side: 'left' | 'right', w: number, every: number) => ({
  [side]: 0, top: -175, width: w, height: H + 175,
  background: `repeating-linear-gradient(currentColor 0 3px, transparent 3px ${every}px)`,
})

export function persona(stats: WrappedStats): Omit<Scene, 'slot'> {
  const index = PERSONAS.findIndex((p) => p.id === stats.persona)
  const me = PERSONAS[index]
  // The reel passes at least one full round, overshoots by one name, then comes back.
  const stop = index < 3 ? index + 14 : index + 7
  const names = Array.from({ length: stop + 3 }, (_, k) => PERSONAS[k % PERSONAS.length].name)

  return {
    id: 'persona', dur: 10, rest: 8.4, bg: PERSONAS[0].bg, fg: PERSONAS[0].fg,
    label: `Your academic persona is ${me.name}. ${me.tagline}`, tiles,
    Front: () => (
      <div className="a reel" style={{ inset: 0, color: PERSONAS[0].fg }}>
        <div className="a dial" style={{ inset: 0, opacity: 0 }}>
          <div className="a" style={tick('left', 8, 35)} />
          <div className="a" style={tick('left', 16, 175)} />
          <div className="a" style={tick('right', 8, 35)} />
          <div className="a" style={tick('right', 16, 175)} />
        </div>
        {names.map((name, k) => (
          <T key={k} f="alegreya" s={88} y={CENTRE - 53} c="currentColor" w={900} lh="106px" k="name">{name}</T>
        ))}
        <T f="sans" s={20} y={298} c={me.fg} w={700} k="intro">Your academic persona is</T>
        <T f="sans" s={22} y={524.5} c={me.fg} w={700} k="tag">{me.tagline}</T>
      </div>
    ),
    build({ $, tiles: pieces, tl, colors }) {
      const reel = $('.reel')[0]
      const dial = $('.dial')[0]
      const els = $('.name')
      const pos = { p: 0 }
      let shown = 0
      const render = () => {
        els.forEach((el, k) => {
          const away = pos.p - k
          el.style.visibility = Math.abs(away) < 2 ? 'visible' : 'hidden'
          gsap.set(el, { y: away * STEP, scale: gsap.utils.interpolate(1, 50 / 88, Math.min(1, Math.abs(away))) })
        })
        gsap.set(dial, { y: mod(pos.p * STEP, 175) })
        const near = Math.round(pos.p)
        if (near !== shown) {
          shown = near
          const p = PERSONAS[mod(near, PERSONAS.length)]
          colors(p.bg, p.fg)
          reel.style.color = p.fg
        }
      }
      render()
      tl.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.25)
      tl.to(dial, { opacity: 1, duration: 0.01 }, LANDED)
      tl.to(pieces, { opacity: 0, duration: 0.01 }, LANDED)
      // The spin waits for the tiles to land, so it starts a little later than in Figma and runs a little shorter.
      const from = LANDED + 0.05
      tl.to(pos, { p: stop + 1, duration: 5.8 - from, ease: SPIN, onUpdate: render }, from)
      ticks(tl, from, 5.8 - from, SPIN, stop + 1)
      tl.to(pos, { p: stop, duration: 0.7, ease: IO, onUpdate: render }, 6.1)
      tl.call(sfx, ['slam'], 6.7)
      tl.fromTo($('.intro'), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 6.85)
      tl.fromTo($('.tag'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.45, ease: BACK }, 7.4)
      tl.call(sfx, ['happy'], 7.45)
    },
  }
}
