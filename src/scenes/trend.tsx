import { gsap } from 'gsap'
import chevrons from '../assets/chevrons.svg'
import { T, Texture, dot, fillTiles, pop, rise, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import { biggestJump, type SemesterStat } from '../stats'

const MINT = '#BFEBD7'
const NAVY = '#07314F'
const RED = '#E63A32'
const TOP = 420
const TALL = 228.8
const AXIS = 699
/** Where the camera holds what it is looking at when it closes in, and how close it gets. */
const EYE = { x: 195, y: 520 }
const CLOSE = 2.4
/** When each beat starts and ends: the fall, the zoom in, the climb, the pull back, and the rest of the line. */
const FALL = [0.5, 2.2]
const ZOOM_IN = [2.4, 3.2]
const CLIMB = [3.6, 5.1]
const ZOOM_OUT = [5.8, 6.7]
const REST = [6.7, 7.3]

type Point = { x: number; y: number }
const mix = (a: Point, b: Point, p: number) => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p })
/** A line drawn as far as `upTo` segments along it, which may end part way through one. */
function drawn(line: Point[], upTo: number) {
  const whole = Math.min(line.length - 1, Math.floor(upTo))
  const part = line.slice(0, whole + 1)
  if (whole < line.length - 1 && upTo > whole) part.push(mix(line[whole], line[whole + 1], upTo - whole))
  return part
}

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
  const bounced = at > 1 && from.gpa < list[at - 2].gpa
  const quip = bounced ? 'You bounced back.' : 'Look at you climb.'
  const levels = [...new Set(list.map((s) => s.level))].map((level) => {
    const xs = points.filter((_, i) => list[i].level === level).map((p) => p.x)
    return { level, x: (xs[0] + xs[xs.length - 1]) / 2 }
  })
  // The points wait unseen where the line's dots will be: the chart draws its own, so that the camera can move them.
  const tiles = fillTiles(
    points.map((p) => ({ x: p.x - 6, y: p.y - 6, w: 12, h: 12, r: 6, c: NAVY, o: 0 })),
    (i) => dot(20 + i * 19, 686, NAVY),
  )
  const low = points[at - 1]
  const high = points[at]
  const last = list.length - 1

  return {
    id: 'trend', dur: 11, rest: 8.2, bg: MINT, fg: NAVY, tiles,
    label: `Your biggest jump was plus ${by.toFixed(2)}, from ${from.gpa.toFixed(2)} to ${to.gpa.toFixed(2)} in ${to.level}L. ${quip}`,
    Back: () => <Texture src={chevrons} />,
    Front: () => (
      <>
        <svg className="a" width="390" height="844" fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ left: 0, top: 0 }}>
          <path className="axis" d={`M24 ${AXIS}H366`} stroke={NAVY} strokeWidth="3" />
          <polyline className="line" stroke={NAVY} strokeWidth="5" />
          <polyline className="after" stroke={NAVY} strokeWidth="5" />
          <polyline className="jump" stroke={RED} strokeWidth="9" />
          {points.map((_, i) => <circle key={i} className="point" fill={i === at - 1 || i === at ? RED : NAVY} />)}
          <circle className="tip" fill={RED} />
        </svg>
        {[from, to].map((s, i) => (
          <div key={i} className="a value" style={{ left: -60, top: 0, width: 120, textAlign: 'center', fontFamily: 'Anton', color: NAVY, opacity: 0 }}>{s.gpa.toFixed(2)}</div>
        ))}
        {/* The line slips out of sight under the words when the camera is close. */}
        <div className="a" style={{ left: 0, top: 0, width: 390, height: 370, background: `linear-gradient(${MINT} 80%, transparent)` }} />
        <T f="familjen" s={22} y={52} c={NAVY} w={700} k="head">YOUR BIGGEST JUMP</T>
        <T f="anton" s={150} y={86} c={NAVY} k="by">+0.00</T>
        <T f="familjen" s={26} y={308} c={NAVY} w={700} k="when">in {to.level}L</T>
        {levels.map((l) => (
          <T key={l.level} f="familjen" s={16} y={710} x={l.x - 30} c={NAVY} w={700} k="level" style={{ width: 60, textAlign: 'center' }}>{l.level}L</T>
        ))}
        <T f="bagel" s={32} y={748} c={RED} k="quip">{quip}</T>
      </>
    ),
    build({ $, tl }) {
      const [line, after, jump, tip, count, axis] = ['.line', '.after', '.jump', '.tip', '.by', '.axis'].map((k) => $(k)[0])
      const dots = $('.point')
      const values = $('.value')
      const levelNames = $('.level')
      const glide = gsap.parseEase('power2.inOut')
      const clock = { t: 0 }
      const beat = ([start, end]: number[]) => gsap.utils.clamp(0, 1, (clock.t - start) / (end - start))
      const draw = () => {
        const fallen = beat(FALL) * (at - 1)
        const climbed = glide(beat(CLIMB))
        const onward = beat(REST) * (last - at)
        const zoom = glide(beat(ZOOM_IN)) - glide(beat(ZOOM_OUT))
        // The camera looks at the low point, then rides the climb up to the high one.
        const head = mix(low, high, climbed)
        const focus = mix(EYE, head, zoom)
        const k = 1 + (CLOSE - 1) * zoom
        const see = (p: Point) => ({ x: EYE.x + (p.x - focus.x) * k, y: EYE.y + (p.y - focus.y) * k })
        const trace = (el: HTMLElement, path: Point[], shown: boolean) => {
          el.setAttribute('points', shown ? path.map((p) => { const q = see(p); return `${q.x},${q.y}` }).join(' ') : '')
        }
        const started = clock.t >= FALL[0]
        trace(line, drawn(points.slice(0, at), fallen), started && fallen > 0)
        trace(jump, [low, head], climbed > 0)
        trace(after, drawn(points.slice(at), onward), onward > 0)
        dots.forEach((el, i) => {
          const reached = i < at ? started && fallen >= i - 1e-6 : i === at ? climbed >= 1 : onward >= i - at - 1e-6 && onward > 0
          const q = see(points[i])
          el.setAttribute('cx', String(q.x))
          el.setAttribute('cy', String(q.y))
          el.setAttribute('r', String(reached ? (i === at - 1 || i === at ? 10 : 6) * (1 + 0.4 * zoom) : 0))
        })
        const q = see(head)
        tip.setAttribute('cx', String(q.x))
        tip.setAttribute('cy', String(q.y))
        tip.setAttribute('r', String(climbed > 0 && climbed < 1 ? 12 : 0))
        // Each end of the jump is named beside its own point: the low one below, the high one above.
        values.forEach((el, i) => {
          const p = see(i ? high : low)
          const size = 20 + 22 * zoom
          el.style.fontSize = `${size}px`
          el.style.transform = `translate(${gsap.utils.clamp(34, 356, p.x)}px, ${i ? p.y - size * 1.5 - 14 : p.y + 11 + 7 * zoom}px)`
          el.style.opacity = String(i ? Number(climbed >= 1) : gsap.utils.clamp(0, 1, (clock.t - FALL[1]) / 0.3))
        })
        count.textContent = `+${(Math.floor(climbed * by * 100 + 1e-6) / 100).toFixed(2)}`
        // The axis and its levels only make sense when the whole line is in view.
        axis.setAttribute('opacity', String(1 - zoom))
        levelNames.forEach((el) => { el.style.opacity = String(gsap.utils.clamp(0, 1, (clock.t - 0.4) / 0.4) * (1 - zoom)) })
      }
      draw()
      tl.to(clock, { t: REST[1], duration: REST[1], ease: 'none', onUpdate: draw }, 0)

      rise(tl, $('.head'), 0.1)
      for (let i = 0; i < at; i++) tl.call(sfx, ['tick'], FALL[0] + (i * (FALL[1] - FALL[0])) / Math.max(1, at - 1))
      tl.call(sfx, ['pop'], ZOOM_IN[1])
      pop(tl, $('.by'), CLIMB[0] - 0.3, 1.4)
      ticks(tl, CLIMB[0], CLIMB[1] - CLIMB[0], glide, 14)
      tl.call(sfx, ['slam'], CLIMB[1])
      tl.fromTo($('.by'), { scale: 1.12 }, { scale: 1, duration: 0.4, ease: 'back.out(2)', immediateRender: false }, CLIMB[1])
      rise(tl, $('.when'), CLIMB[1] + 0.2)
      pop(tl, $('.quip'), REST[1] + 0.2, 1.4)
      tl.call(sfx, ['happy'], REST[1] + 0.2)
    },
  }
}
