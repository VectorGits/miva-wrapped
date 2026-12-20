import { gsap } from 'gsap'
import { IO, T, dot, fillTiles, fit, rise, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'

const RED = '#E63A32'
const CREAM = '#FFF5E1'
const MAROON = '#4D1418'
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEPT', 'OCT', 'NOV', 'DEC']
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))
const YEARS = Array.from({ length: 100 }, (_, i) => String(2000 + i))

/** Seconds on screen. */
const DUR = 7.5
/** Where the chosen row sits, and the shape of a wheel: rows are STEP degrees apart around a point RADIUS away. */
const MIDDLE = 380
const RADIUS = 400
const STEP = 9.5
/** The year wheel lies along the bottom edge: the middle of its chosen row, and the angle between years. */
const BOTTOM = 712
const YEAR_STEP = 27
/** Rows kept either side of the chosen one. */
const REACH = 4
/** Gap from the screen edge to the chosen word, and how far an arrow jabs toward it. */
const INSET = 56
const JAB = 13

const settle = gsap.parseEase('power1.out')

/** A wheel spins quickly, then clicks through its last three rows. `clicks` are when those start. */
interface Spin {
  list: string[]
  target: number
  travel: number
  clicks: [number, number, number]
}
const FROM = 0.6
/** The row (as a fraction while moving) under the arrow at time t. */
function position({ target, travel, clicks }: Spin, t: number) {
  const spin = settle(gsap.utils.clamp(0, 1, (t - FROM) / (clicks[0] - FROM)))
  const clicked = clicks.reduce((sum, at) => sum + IO(gsap.utils.clamp(0, 1, (t - at) / 0.22)), 0)
  return target - travel + (travel - 3) * spin + clicked
}

/** Turns one wheel's rows to show time t. side -1 is the left wheel, 1 the right, 0 the bottom one. */
function turn(rows: HTMLElement[], arrow: HTMLElement, spin: Spin, side: -1 | 0 | 1, t: number) {
  const at = position(spin, t)
  const nearest = Math.round(at)
  rows.forEach((row, i) => {
    const index = nearest + i - REACH
    const k = index - at
    const away = Math.abs(k)
    row.textContent = spin.list[((index % spin.list.length) + spin.list.length) % spin.list.length]
    // Rows shrink the further they are from active, about their own spot on the arc rather than the wheel's centre.
    const size = Math.max(0.4, 1 - away * 0.19)
    const [x, y] = side ? [-side * RADIUS, 0] : [0, -RADIUS]
    const turned = side ? -side * k * STEP : k * YEAR_STEP
    row.style.transform = `rotate(${turned}deg) translate(${x}px, ${y}px) scale(${size}) translate(${-x}px, ${-y}px)`
    row.style.opacity = String(away < 1 ? 1 - 0.55 * away : Math.max(0, 0.45 - (away - 1) * 0.17))
    row.style.filter = away < 0.15 ? 'none' : `blur(${Math.min(4, away * 1.3).toFixed(1)}px)`
  })
  // Furthest out halfway between two rows, which is the moment the active one changes.
  const jab = JAB * Math.sin(Math.PI * (at - Math.floor(at)))
  arrow.style.transform = side ? `translateX(${-side * jab}px)` : `translateY(${-jab}px)`
}

/** Where the story began: a month wheel and a day wheel spin until they land on the first semester. */
export function start(stats: WrappedStats, began: string): Omit<Scene, 'slot'> {
  const [year, month, day] = began.split('-').map(Number)
  const wheels: Spin[] = [
    { list: MONTHS, target: month - 1, travel: 22, clicks: [2, 2.35, 2.7] },
    // The day keeps going after the month has landed.
    { list: DAYS, target: day - 1, travel: 34, clicks: [2.9, 3.3, 3.75] },
    // The year comes last.
    { list: YEARS, target: year - 2000, travel: 14, clicks: [4.2, 4.65, 5.15] },
  ]
  const daysIn = 4
  const landed = 5.4
  const head = stats.name ? `${stats.name.toUpperCase()}, IT STARTED ON` : 'IT ALL STARTED ON'
  // Nothing but the wheels: every tile waits out of sight.
  const tiles = fillTiles([], (i) => dot(20 + i * 19, 560, CREAM))

  /** Each wheel hugs its own edge of the card and bows toward the middle, around a point off that edge. */
  const Wheel = ({ side, k }: { side: -1 | 1; k: string }) => (
    <>
      {Array.from({ length: REACH * 2 + 1 }, (_, i) => (
        <div
          key={i} className={'t ' + k}
          style={{
            top: MIDDLE - 55, height: 110, lineHeight: '110px', fontFamily: 'Anton', fontSize: 88, color: CREAM,
            ...(side < 0 ? { left: INSET } : { right: INSET }),
            transformOrigin: side < 0 ? `${-RADIUS}px 50%` : `calc(100% + ${RADIUS}px) 50%`,
          }}
        />
      ))}
      <svg className={'a arrow ' + k + '-arrow'} width="34" height="28" viewBox="0 0 34 28" style={{ top: MIDDLE - 14, left: side < 0 ? 8 : 348 }}>
        <path d="M2 14H29M18 3 30 14 18 25" fill="none" stroke={MAROON} strokeWidth="6" transform={side < 0 ? undefined : 'rotate(180 17 14)'} />
      </svg>
    </>
  )

  /** The same idea turned on its side: an arch along the bottom edge, around a point below it. */
  const YearWheel = () => (
    <>
      {Array.from({ length: REACH * 2 + 1 }, (_, i) => (
        <div
          key={i} className="t bottom"
          style={{
            top: BOTTOM - 55, left: 0, width: 390, height: 110, lineHeight: '110px', textAlign: 'center',
            fontFamily: 'Anton', fontSize: 92, color: CREAM, transformOrigin: `50% calc(50% + ${RADIUS}px)`,
          }}
        />
      ))}
      <svg className="a arrow bottom-arrow" width="28" height="34" viewBox="0 0 28 34" style={{ top: 778, left: 181 }}>
        <path d="M14 32V5M3 16 14 4 25 16" fill="none" stroke={MAROON} strokeWidth="6" />
      </svg>
    </>
  )

  return {
    id: 'start', dur: DUR, rest: 6, bg: RED, fg: CREAM, tiles,
    label: `It started on ${day} ${MONTHS[month - 1]} ${year}.`,
    Front: () => (
      <>
        <T f="anton" s={fit('Anton', head, 34, 342)} y={46} c={MAROON} k="head">{head}</T>
        <Wheel side={-1} k="left" />
        <Wheel side={1} k="right" />
        <YearWheel />
      </>
    ),
    build({ $, tl }) {
      const rows = [$('.left'), $('.right'), $('.bottom')]
      const arrows = [$('.left-arrow')[0], $('.right-arrow')[0], $('.bottom-arrow')[0]]
      const sides = [-1, 1, 0] as const
      const clock = { t: 0 }
      const draw = () => wheels.forEach((spin, i) => turn(rows[i], arrows[i], spin, sides[i], clock.t))
      draw()
      tl.to(clock, { t: DUR, duration: DUR, ease: 'none', onUpdate: draw }, 0)
      // One tick for each day that passes the arrow.
      const [, days] = wheels
      const length = daysIn - FROM
      ticks(tl, FROM, length, (x) => (position(days, FROM + x * length) - position(days, 0)) / days.travel, days.travel)
      rise(tl, $('.head'), 0.2)
      // Fade only: the arrows' transforms belong to the wheels.
      tl.fromTo($('.arrow'), { opacity: 0 }, { opacity: 1, duration: 0.45 }, 0.3)
      tl.call(sfx, ['pop'], landed)
    },
  }
}
