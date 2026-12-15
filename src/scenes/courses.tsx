import { BACK, Band, LANDED, OUT, ROLL, T, dot, fillTiles, marquee, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'

const TEAL = '#008080'
const BEIGE = '#F5F5DC'
const DEEP = '#005A5A'
const SEP = '  •  '

// Bands are 520 x 56 and tilt by 5 degrees around their centre.
const BEIGE_BAND = { left: -68.5, top: 685.2 }
const DEEP_BAND = { left: -68.4, top: 740.5 }

export function courses(stats: WrappedStats): Omit<Scene, 'slot'> {
  const digits = String(stats.courses).split('').map(Number)
  const n = digits.length
  const cell = n > 2 ? 118 : 165
  const size = n > 2 ? 215 : 300
  const left = (390 - cell * n) / 2
  // The first digit rolls straight to its value, later ones spin around twice first.
  const strips = digits.map((d, i) => Array.from({ length: (i ? 20 : 0) + d + 1 }, (_, v) => v % 10))
  const codes = stats.codes.length ? stats.codes : ['MIVA']
  const repeat = (list: string[], min: number) => Array.from({ length: Math.max(1, Math.ceil(min / list.length)) }, () => list).flat()
  const line = repeat(codes, 12).join(SEP) + SEP
  const reversed = repeat([...codes].reverse(), 12).join(SEP) + SEP
  const wall = repeat(codes, 10)

  const tiles = fillTiles([], (i) => dot(i % 2 ? 110 : 280, 270, BEIGE))
  tiles[18] = { x: BEIGE_BAND.left, y: BEIGE_BAND.top, w: 520, h: 56, c: BEIGE, rot: -5 }
  tiles[17] = { x: DEEP_BAND.left, y: DEEP_BAND.top, w: 520, h: 56, c: DEEP, rot: 5 }

  return {
    id: 'courses', dur: 8, rest: 4, bg: TEAL, fg: BEIGE, label: `You took on ${stats.courses} courses. That's a lot!`, tiles,
    // A wallpaper of the student's own course codes, as one SVG.
    Back: () => (
      <svg className="a" width="390" height="844" style={{ fontFamily: 'Anton', fontSize: 13, letterSpacing: '.08em', fill: '#007070' }}>
        {Array.from({ length: 19 }, (_, r) => {
          const from = (r * 4) % wall.length
          return (
            <text key={r} x={r % 2 ? -44 : -12} y={60 + r * 35} style={{ whiteSpace: 'pre' }}>
              {[...wall.slice(from), ...wall.slice(0, from)].slice(0, 10).join(' · ')}
            </text>
          )
        })}
      </svg>
    ),
    Front: () => (
      <>
        <T f="brico" s={52} y={48} c={BEIGE} w={400} k="head">YOU TOOK ON</T>
        {strips.map((strip, i) => (
          <div key={i} className="clip" style={{ left: left + i * cell, top: 124, width: cell, height: 300 }}>
            <div className="strip reel" style={{ fontSize: size, lineHeight: '300px', color: BEIGE }}>
              {strip.map((d, j) => <div key={j}>{d}</div>)}
            </div>
          </div>
        ))}
        <T f="choko" s={64} y={424} c={BEIGE} lh={1.1} k="word">{stats.courses === 1 ? 'COURSE' : 'COURSES'}</T>
        <T f="sans" s={22} y={557} c={BEIGE} w={600} k="cap">{stats.courses >= 20 ? "That's a Lot!" : 'And counting.'}</T>
        <Band k="deep" text={reversed} bg={DEEP} c={BEIGE} style={DEEP_BAND} />
        <Band k="beige" text={line} bg={BEIGE} c={TEAL} style={BEIGE_BAND} />
      </>
    ),
    build({ $, tl }) {
      tl.fromTo($('.head'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 0.2)
      $('.reel').forEach((el, i) => {
        tl.fromTo(el, { y: 0 }, { y: -300 * (strips[i].length - 1), duration: i ? 2.6 : 2.2, ease: ROLL }, 0.4)
      })
      ticks(tl, 0.4, 2.6, ROLL, strips[n - 1].length - 1)
      tl.fromTo($('.word'), { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, duration: 0.5, ease: BACK }, 2.7)
      tl.call(sfx, ['slam'], 2.85)
      tl.fromTo($('.cap'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, 3.3)
      tl.set($('.deep'), { rotation: 5 }, 0).set($('.beige'), { rotation: -5 }, 0)
      tl.fromTo($('.band'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, LANDED)
      marquee(tl, $('.beige-track')[0], 65, -1)
      marquee(tl, $('.deep-track')[0], 65, 1)
    },
  }
}
