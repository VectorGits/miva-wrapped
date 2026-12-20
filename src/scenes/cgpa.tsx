import { gsap } from 'gsap'
import { BACK, FONTS, OUT, T, TILE_COUNT, fit, rise, ticks, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { degreeClass, type WrappedStats } from '../stats'

const WINE = '#7F011F'
const SAND = '#F5EBD0'

/** The pointer stays here while the ruler runs past it. */
const POINTER = 452
/** Card pixels per whole grade point: the ruler is several screens long. */
const SCALE = 900
/** The part of the card where the ruler is in clear view. */
const VIEW = { top: 112, bottom: 724 }
/** Where a value sits on the ruler, measured from its top end at 5.00. */
const along = (value: number) => (5 - value) * SCALE
/** The classes, lowest first: where each begins, its name on the ruler, and how to say you are heading for it. */
const CLASSES = [
  { from: 0, name: 'WARMING\nUP', next: '' },
  { from: 1.5, name: 'THIRD\nCLASS', next: 'Third Class' },
  { from: 2.4, name: '2ND CLASS\nLOWER', next: 'a 2:2' },
  { from: 3.5, name: '2ND CLASS\nUPPER', next: 'a 2:1' },
  { from: 4.5, name: 'FIRST\nCLASS', next: 'First Class' },
]
/** One stretch of the climb: the marker runs to `to` between the two times. */
export interface Leg {
  start: number
  end: number
  to: number
  /** The class line this stretch arrives at. */
  reaches?: number
  /** How far along this stretch it is, 0 to 1, at the time 0 to 1. */
  ease: (p: number) => number
}

/** How fast it is still going as it passes a class line, in grade points a second. */
const CRUISE = 0.4

/**
 * The climb, without a stop on the way: it speeds up between class lines, slows to pass each one, and speeds up
 * again. It only comes to rest on the real number.
 */
export function climbPath(cgpa: number): Leg[] {
  const stops: number[] = CLASSES.slice(1).map((c) => c.from).filter((from) => from <= cgpa)
  if (cgpa > (stops.at(-1) ?? 0) || !stops.length) stops.push(cgpa)
  let t = 0.9
  let at = 0
  return stops.map((to, i) => {
    const distance = to - at
    const from = i ? CRUISE : 0
    const into = i < stops.length - 1 ? CRUISE : 0
    // A very short last stretch has to be quick, or the marker would have to back up to arrive at rest.
    const length = Math.max(0.05, Math.min(0.5 + 0.4 * distance, from ? (2 * distance) / from : Infinity))
    // A cubic with the speed given at both ends.
    const m0 = distance ? (from * length) / distance : 0
    const m1 = distance ? (into * length) / distance : 0
    const ease = (p: number) => (p ** 3 - 2 * p * p + p) * m0 + (3 * p * p - 2 * p ** 3) + (p ** 3 - p * p) * m1
    const leg = { start: t, end: t + length, to, reaches: CLASSES.some((c) => c.from === to && to > 0) ? to : undefined, ease }
    t += length
    at = to
    return leg
  })
}

/** What is left to aim for. */
export function gap(cgpa: number) {
  const next = CLASSES.find((c) => c.from > cgpa)
  if (next) return `${(next.from - cgpa).toFixed(2)} from ${next.next}.`
  return cgpa >= 5 ? 'A perfect score.' : `${(5 - cgpa).toFixed(2)} from perfect.`
}

/** One tick every 0.02. The ones by the pointer stretch out, the rest lie short and faint. */
const TICKS = Array.from({ length: 251 }, (_, i) => ({ value: i / 50, major: i % 5 === 0 }))
const REACH = 150

const MARKS = Array.from({ length: 51 }, (_, i) => i / 10)

const CONFETTI = Array.from({ length: 34 }, (_, i) => ({ x: (i * 97) % 380, w: 7 + (i % 3) * 3, h: 10 + ((i * 7) % 4) * 4, turn: ((i * 53) % 90) - 45, fall: 1.4 + ((i * 29) % 10) / 10 }))

// The floor STAND? stood on rises to the pointer and tucks in behind the flag.
const piece = 180 / TILE_COUNT
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => ({ x: 80 + i * piece, y: POINTER - 4, w: piece + 0.6, h: 8, c: SAND }))

export function cgpa(stats: WrappedStats): Omit<Scene, 'slot'> {
  const cls = degreeClass(stats.cgpa)
  const legs = climbPath(stats.cgpa)
  const land = legs[legs.length - 1].end
  const mine = CLASSES.reduce((found, c, i) => (stats.cgpa >= c.from ? i : found), 0)
  const note = gap(stats.cgpa)
  /** Each class's stretch of ruler, from the top of the class down. */
  const spans = CLASSES.map((c, i) => ({ top: along(CLASSES[i + 1]?.from ?? 5), bottom: along(c.from) }))

  return {
    id: 'cgpa', dur: land + 4.2, rest: land + 3, bg: WINE, fg: SAND, tiles,
    label: `Your CGPA is ${stats.cgpa.toFixed(2)}. That's ${cls.label.toLowerCase()}. ${note}`,
    Back: () => (
      // Faint chevrons that drift past more slowly than the ruler, for depth.
      <svg className="a drift" width="390" height="1100" style={{ left: 0, top: -180 }}>
        {Array.from({ length: 36 }, (_, i) => (
          <path key={i} d={`M${70 + (i % 3) * 90} ${Math.floor(i / 3) * 90 + (i % 3) * 22 + 24}l18 -18 18 18`} fill="none" stroke={SAND} strokeWidth={5} opacity={0.07} />
        ))}
      </svg>
    ),
    Front: () => (
      <>
        <div className="a climb" style={{ left: 0, top: 0, width: 390, height: 844 }}>
          <div className="a ruler" style={{ left: 0, top: 0, width: 390, height: along(0) }}>
            {spans.map((span, i) => (
              <div key={i} className="a zone" style={{ left: 290, width: 100, top: span.top, height: span.bottom - span.top, background: SAND, opacity: i % 2 ? 0.16 : 0.08 }} />
            ))}
            <svg className="a" width="390" height={along(0) + 4} style={{ left: 0, top: -2, overflow: 'visible' }}>
              {TICKS.map(({ value, major }) => (
                <rect key={value} className="tick" x={12} y={along(value) + (major ? 0 : 0.75)} width={major ? 24 : 12} height={major ? 4 : 2.5} fill={SAND} opacity={major ? 0.55 : 0.3} />
              ))}
              {CLASSES.slice(1).map((c) => (
                <path key={c.from} d={`M18 ${along(c.from) + 2}H390`} stroke={SAND} strokeWidth={4} strokeDasharray="10 9" />
              ))}
              <path d={`M0 ${along(0) + 2}H390`} stroke={SAND} strokeWidth={6} />
            </svg>
            {MARKS.map((v) => (
              <div key={v} className="t mark-n" style={{ left: 88, top: along(v) - 24, height: 48, lineHeight: '48px', fontFamily: FONTS.shoulders, fontWeight: 900, fontSize: 30, color: SAND, transformOrigin: '0 50%' }}>
                {v.toFixed(1)}
              </div>
            ))}
          </div>
          {CLASSES.map((c) => (
            <div key={c.from} className="a name" style={{ left: 40, top: POINTER - 30, width: 600, height: 60, display: 'grid', placeItems: 'center', fontFamily: FONTS.shoulders, fontWeight: 900, fontSize: 38, color: SAND, whiteSpace: 'nowrap' }}>
              {c.name.replace('\n', ' ')}
            </div>
          ))}
        </div>
        {/* The ruler fades out under the heading and the closing line. */}
        <div className="a" style={{ left: 0, top: 0, width: 390, height: 190, background: `linear-gradient(${WINE} 55%, transparent)` }} />
        <div className="a" style={{ left: 0, bottom: 0, width: 390, height: 160, background: `linear-gradient(transparent, ${WINE} 55%)` }} />
        <T f="shoulders" s={38} w={900} y={50} c={SAND} k="head">WHERE YOU STAND</T>
        {/* The pointer: a flag carrying your number, level with its place on the ruler. */}
        <div className="a marker" style={{ left: 74, top: POINTER - 56, width: 210, height: 112, transformOrigin: '0 50%' }}>
          <svg className="a" width="210" height="112" style={{ left: 0, top: 0 }}>
            <path className="flag" d="M0 56 30 0H200a10 10 0 0 1 10 10v92a10 10 0 0 1-10 10H30Z" fill={SAND} />
          </svg>
          <div className="t value" style={{ left: 26, width: 184, top: 0, lineHeight: '110px', textAlign: 'center', fontFamily: FONTS.shoulders, fontWeight: 900, fontSize: 82, color: WINE }}>0.00</div>
        </div>
        <T f="brico" s={fit('Bricolage Grotesque Variable', note, 26, 350)} y={744} c={SAND} w={700} k="note">{note}</T>
        {CONFETTI.map((p, i) => (
          <div key={i} className="a confetti" style={{ left: p.x, top: -30, width: p.w, height: p.h, background: i % 3 ? SAND : '#F6B2C1', opacity: 0 }} />
        ))}
      </>
    ),
    build({ $, tl }) {
      const [ruler, drift, value] = ['.ruler', '.drift', '.value'].map((k) => $(k)[0])
      const marks = $('.mark-n')
      const lines = $('.tick')
      const names = $('.name')
      const zones = $('.zone')
      const flag = $('.flag')[0]
      const clock = { t: 0 }
      const draw = () => {
        let shown = 0
        let from = 0
        for (let i = 0; i < legs.length && clock.t > legs[i].start; i++) {
          const leg = legs[i]
          shown = from + (leg.to - from) * leg.ease(Math.min(1, (clock.t - leg.start) / (leg.end - leg.start)))
          from = leg.to
        }
        const offset = POINTER - along(shown)
        ruler.style.transform = `translateY(${offset}px)`
        drift.style.transform = `translateY(${(shown * SCALE * 0.35) % 90}px)`
        value.textContent = (Math.floor(shown * 100 + 1e-6) / 100).toFixed(2)
        lines.forEach((tick, i) => {
          const { value, major } = TICKS[i]
          // A smooth swell: full at the pointer, gone REACH pixels away.
          const near = Math.max(0, 1 - Math.abs(along(value) + offset - POINTER) / REACH)
          const swell = near * near * (3 - 2 * near)
          const rest = major ? 24 : 12
          tick.setAttribute('width', String(rest + (58 - rest) * swell))
          tick.setAttribute('opacity', String((major ? 0.55 : 0.3) * (1 - swell) + swell))
        })
        marks.forEach((mark, i) => {
          // Grey and small until they near the pointer; gone where the flag covers them.
          const away = Math.abs(along(MARKS[i]) + offset - POINTER)
          mark.style.transform = `scale(${1 + 0.7 * Math.max(0, 1 - away / 270)})`
          mark.style.opacity = String(0.38 * gsap.utils.clamp(0, 1, (away - 62) / 30))
        })
        const landed = clock.t >= land
        CLASSES.forEach((c, i) => {
          const home = landed && i === mine
          // A class's name stays in the middle of whatever part of it can be seen.
          const top = Math.max(VIEW.top, spans[i].top + offset)
          const bottom = Math.min(VIEW.bottom, spans[i].bottom + offset)
          const room = Math.max(0, bottom - top)
          const width = c.name.length * 17
          names[i].style.transform = `translate(0px, ${(top + bottom) / 2 - POINTER}px) rotate(-90deg)`
          names[i].style.opacity = String(gsap.utils.clamp(0, 1, (room - width) / 60) * (shown >= c.from ? 1 : 0.45))
          names[i].style.color = home ? WINE : SAND
          zones[i].style.opacity = home ? '1' : String(i % 2 ? 0.16 : 0.08)
        })
        flag.setAttribute('fill', landed ? '#FFFFFF' : SAND)
      }
      draw()
      tl.to(clock, { t: land + 0.1, duration: land + 0.1, ease: 'none', onUpdate: draw }, 0)

      rise(tl, $('.head'), 0.1)
      tl.fromTo($('.climb'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.4)
      tl.fromTo($('.marker'), { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.45, ease: OUT }, 0.4)
      legs.forEach((leg, i) => {
        const climbed = leg.to - (legs[i - 1]?.to ?? 0)
        ticks(tl, leg.start, leg.end - leg.start, leg.ease, Math.round(climbed * 6))
        if (leg.reaches === undefined) return
        // Reaching a class line: a thud, and the flag kicks.
        tl.call(sfx, ['slam'], leg.end)
        tl.fromTo($('.marker'), { scale: 1.14 }, { scale: 1, duration: 0.35, ease: BACK, immediateRender: false }, leg.end)
      })

      // Home, and the confetti goes up once.
      tl.fromTo($('.marker'), { scale: 1.2 }, { scale: 1, duration: 0.5, ease: BACK, immediateRender: false }, land)
      tl.call(sfx, [cls.party ? 'happy' : 'pop'], land)
      if (cls.party) {
        $('.confetti').forEach((el, i) => {
          const p = CONFETTI[i]
          tl.fromTo(el, { opacity: 1, y: 0, rotation: 0 }, { opacity: 1, y: 900, rotation: p.turn * 9, duration: p.fall, ease: 'power1.in', immediateRender: false }, land + (i % 6) * 0.06)
        })
      }
      rise(tl, $('.note'), land + 0.9, { y: 14 })
    },
  }
}
