import chevrons from '../assets/chevrons.svg'
import { T, Texture, dot, fillTiles, pop, rise, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { biggestJump, type SemesterStat } from '../stats'

const MINT = '#BFEBD7'
const NAVY = '#07314F'
const RED = '#E63A32'
const TOP = 420
const TALL = 228.8

/** Where each semester sits. The highest GPA touches the top of the chart and the lowest its bottom. */
export function chartPoints(list: SemesterStat[]) {
  const gpas = list.map((s) => s.gpa)
  const max = Math.max(...gpas)
  const span = max - Math.min(...gpas) || 1
  return list.map((s, i) => ({ x: 38 + (i * 314) / (list.length - 1), y: TOP + ((max - s.gpa) / span) * TALL }))
}

export function trend(list: SemesterStat[]): Omit<Scene, 'slot'> {
  const { at, by } = biggestJump(list)!
  const from = list[at - 1]
  const to = list[at]
  const points = chartPoints(list)
  const peak = list.reduce((best, s, i) => (s.gpa >= list[best].gpa ? i : best), 0)
  const bounced = at > 1 && from.gpa < list[at - 2].gpa
  const quip = bounced ? 'You bounced back.' : 'Look at you climb.'
  const levels = [...new Set(list.map((s) => s.level))].map((level) => {
    const xs = points.filter((_, i) => list[i].level === level).map((p) => p.x)
    return { level, x: (xs[0] + xs[xs.length - 1]) / 2 }
  })
  const jumping = (i: number) => i === at - 1 || i === at
  const marks: Tile[] = points.map((p, i) => {
    const r = jumping(i) ? 10 : 6
    return { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2, r, c: jumping(i) ? RED : NAVY, o: 0 }
  })
  marks.push({ x: 24, y: 686, w: 342, h: 3, c: NAVY, r: 1.5, o: 0 })
  const tiles = fillTiles(marks, (i) => dot(20 + i * 19, 686, NAVY))
  const path = (part: { x: number; y: number }[]) => part.map((p) => `${p.x},${p.y}`).join(' ')
  const line = { pathLength: 1, strokeDasharray: '1 2' }

  return {
    id: 'trend', dur: 8, rest: 5.4, bg: MINT, fg: NAVY, tiles,
    label: `Your biggest jump was plus ${by.toFixed(2)}, from ${from.gpa.toFixed(2)} to ${to.gpa.toFixed(2)} in ${to.level}L.`,
    Back: () => (
      <>
        <Texture src={chevrons} />
        {/* Behind the tiles, so the points sit on the line. */}
        <svg className="a" width="390" height="844" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline className="line" points={path(points.slice(0, at))} stroke={NAVY} strokeWidth="5" {...line} />
          {at < list.length - 1 && <polyline className="after" points={path(points.slice(at))} stroke={NAVY} strokeWidth="5" {...line} />}
          <polyline className="jump" points={path([points[at - 1], points[at]])} stroke={RED} strokeWidth="9" {...line} />
        </svg>
      </>
    ),
    Front: () => (
      <>
        <T f="familjen" s={22} y={52} c={NAVY} w={700} k="head">YOUR BIGGEST JUMP</T>
        <T f="anton" s={150} y={86} c={NAVY} k="by">+{by.toFixed(2)}</T>
        <T f="familjen" s={26} y={308} c={NAVY} w={700} k="from">{from.gpa.toFixed(2)} → {to.gpa.toFixed(2)} in {to.level}L</T>
        <T f="anton" s={20} y={points[peak].y - 38} x={points[peak].x - 30} c={NAVY} k="peak" style={{ width: 60, textAlign: 'center' }}>{list[peak].gpa.toFixed(2)}</T>
        {levels.map((l) => (
          <T key={l.level} f="familjen" s={16} y={700} x={l.x - 30} c={NAVY} w={700} k="level" style={{ width: 60, textAlign: 'center' }}>{l.level}L</T>
        ))}
        <T f="bagel" s={32} y={748} c={RED} k="quip">{quip}</T>
      </>
    ),
    build({ $, tiles: mark, tl }) {
      rise(tl, $('.head'), 0.1)
      pop(tl, $('.by'), 0.4, 1.7)
      tl.call(sfx, ['slam'], 0.55)
      rise(tl, $('.from'), 1)
      tl.fromTo(mark[list.length], { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 0.5, ease: 'out', immediateRender: false }, 1.2)
      tl.fromTo($('.level'), { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.1 }, 1.3)

      // The line draws up to the jump, then past it, and the jump itself comes last in red.
      const draw = (selector: string, start: number, duration: number) => {
        // Hidden until its turn, or the round cap would show as a dot.
        tl.fromTo($(selector), { opacity: 0 }, { opacity: 1, duration: 0.05 }, start)
        tl.fromTo($(selector), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration, ease: 'none' }, start)
      }
      const span = 1.8 / Math.max(1, list.length - 2)
      draw('.line', 1.6, Math.max(0.01, (at - 1) * span))
      if (at < list.length - 1) draw('.after', 1.6 + at * span, (list.length - 1 - at) * span)
      points.forEach((_, i) => {
        const when = i === at ? 4.1 : 1.6 + i * span
        tl.fromTo(mark[i], { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back', immediateRender: false }, when)
        tl.call(sfx, ['tick'], when)
      })
      rise(tl, $('.peak'), 1.6 + peak * span, { y: 10 }, 0.3)
      draw('.jump', 3.6, 0.5)
      tl.call(sfx, ['pop'], 4.1)
      pop(tl, $('.quip'), 4.4, 1.4)
      tl.call(sfx, ['happy'], 4.4)
    },
  }
}
