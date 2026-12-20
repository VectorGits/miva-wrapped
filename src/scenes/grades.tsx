import graphPaper from '../assets/graph-paper.svg'
import letterA from '../assets/letter-a.svg'
import { BACK, T, Texture, dot, fillTiles, fit, pop, rise, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import { ordinal, type WrappedStats } from '../stats'

const CREAM = '#FFF5E1'
const INK = '#2A1710'
const TOMATO = '#FF350F'
const RED = '#E63A32'
export const GRADE_COLOURS: Record<string, string> = { A: TOMATO, B: '#16587B', C: '#F26B2C', D: '#6A35A0', E: '#008080', F: INK }
const BLANK = '#EDDFC0'
/** The foot of the bars, and how tall the biggest one ends up. */
const BASE = 676
const TALLEST = 420
const STUB = 28
/** The room the wall of courses has above the bars, and the space between its tiles. */
const WALL = { top: 176, height: 424, width: 362 }
const GAP = 5

/** One tile per course in a plain wall, each as large as the room allows. */
export function wallLayout(total: number) {
  let cols = 6
  let size = 0
  let rows = 0
  for (; ; cols++) {
    size = Math.min(64, (WALL.width - GAP * (cols - 1)) / cols)
    rows = Math.ceil(total / cols)
    if (rows * (size + GAP) - GAP <= WALL.height) break
  }
  const step = size + GAP
  const left = (390 - cols * step + GAP) / 2
  const top = WALL.top + (WALL.height - rows * step + GAP) / 2
  const spots = Array.from({ length: total }, (_, i) => ({ x: left + (i % cols) * step, y: top + Math.floor(i / cols) * step, row: Math.floor(i / cols), col: i % cols }))
  return { size, spots }
}

/** When the tiles leave the wall, how long each takes to reach its bar, and how long they keep leaving. */
const LEAVE = 3.9
const FLIGHT = 0.45
const STREAM = 2.2
/** How long a bar takes to swallow one tile. */
const GULP = 0.15

export function breakdown(grades: NonNullable<WrappedStats['grades']>): Omit<Scene, 'slot'> {
  const total = grades.reduce((sum, g) => sum + g.count, 0)
  const most = Math.max(...grades.map((g) => g.count))
  const { size, spots } = wallLayout(total)
  // Up to three letters sit exactly as in Figma; more of them share the same width.
  const gap = grades.length > 3 ? 10 : 18
  const w = Math.min(98, (330 - gap * (grades.length - 1)) / grades.length)
  const left = (390 - w * grades.length - gap * (grades.length - 1)) / 2
  const bars = grades.map((g, i) => ({ ...g, x: left + i * (w + gap), h: Math.max(86, (TALLEST * g.count) / most) }))

  // Which course sits where in the wall: scrambled, but the same every time.
  const scramble = Array.from({ length: total }, (_, i) => i).sort((a, b) => ((a * 7919 + 13) % 1009) - ((b * 7919 + 13) % 1009) || a - b)
  const courses = grades.flatMap((g, bar) => Array.from({ length: g.count }, () => bar))
  const cells = courses.map((bar, i) => ({ bar, from: spots[scramble.indexOf(i)] }))
  // The wall empties from the bottom up, staying clear of the bars rising beneath it.
  const queue = [...cells].sort((a, b) => b.from.row - a.from.row || a.from.col - b.from.col)
  const arrives = new Map(queue.map((cell, turn) => [cell, LEAVE + FLIGHT + (turn / Math.max(1, total - 1)) * STREAM]))
  const arrivals = grades.map((_, bar) => cells.filter((c) => c.bar === bar).map((c) => arrives.get(c)!))
  const FULL = LEAVE + FLIGHT + STREAM + GULP
  /** How much of a bar is filled at a moment, from 0 to 1. */
  const filled = (bar: number, t: number) => arrivals[bar].reduce((sum, at) => sum + Math.min(1, Math.max(0, (t - at) / GULP)), 0) / arrivals[bar].length
  const heightAt = (bar: number, t: number) => STUB + (bars[bar].h - STUB) * filled(bar, t)

  const top = grades.reduce((a, b) => (b.count > a.count ? b : a)).symbol
  const quip = top === 'A' ? 'That’s a lot of A’s.' : top === 'B' ? 'Solid B territory.' : 'Every one counts.'
  const spoken = grades.map((g) => `${g.count} ${g.symbol}`).join(', ')
  // The bars wait as empty stubs under the wall.
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: BASE - STUB, w, h: STUB, c: GRADE_COLOURS[b.symbol] ?? INK, r: 14 })),
    (i) => dot(20 + i * 19, BASE, BLANK),
  )

  /** The wall goes up and turns over in a ripple from one corner. */
  const lastDiagonal = Math.max(...spots.map((s) => s.row + s.col)) || 1
  const flipAt = (i: number) => 1.5 + ((cells[i].from.row + cells[i].from.col) / lastDiagonal) * 1.7

  return {
    id: 'grades', dur: 11, rest: 8, bg: CREAM, fg: INK, tiles, label: `Your grades across ${total} courses: ${spoken}. ${quip}`,
    Back: () => <Texture src={graphPaper} />,
    Front: () => (
      <>
        <T f="brico" s={fit('Bricolage Grotesque Variable', `YOUR ${total} GRADES`, 44, 358)} y={50} c={INK} w={800} k="head" style={{ fontVariationSettings: '"opsz" 14' }}>YOUR {total} {total === 1 ? 'GRADE' : 'GRADES'}</T>
        <div className="a tally" style={{ left: 12, width: 366, top: 114, display: 'flex', justifyContent: 'center', gap: grades.length > 4 ? 5 : 10 }}>
          {grades.map((g) => (
            <div key={g.symbol} style={{ background: GRADE_COLOURS[g.symbol] ?? INK, color: CREAM, borderRadius: 10, font: `${grades.length > 4 ? 19 : 28}px 'Anton'`, padding: grades.length > 4 ? '2px 7px 4px' : '2px 14px 4px', whiteSpace: 'pre' }}>
              {g.symbol}{'  '}<span className="n">0</span>
            </div>
          ))}
        </div>
        {bars.map((b) => (
          <T key={b.symbol} f="anton" s={56} y={BASE - STUB - 86} x={b.x} c={INK} k="count" style={{ width: w, textAlign: 'center', opacity: 0 }}>0</T>
        ))}
        {bars.map((b) => (
          <T key={b.symbol} f="anton" s={50} y={596} x={b.x} c={CREAM} k="letter" style={{ width: w, textAlign: 'center', opacity: 0 }}>{b.symbol}</T>
        ))}
        {cells.map((c, i) => (
          <div key={i} className="a cell" style={{ left: 0, top: 0, width: size, height: size, borderRadius: size * 0.2, background: BLANK, display: 'grid', placeItems: 'center', font: `${size * 0.62}px 'Anton'`, color: CREAM }}>
            <span style={{ opacity: 0 }}>{grades[c.bar].symbol}</span>
          </div>
        ))}
        <T f="shrik" s={34} y={714} c={TOMATO} k="quip">{quip}</T>
      </>
    ),
    build({ $, tiles: bar, tl }) {
      const tally = $('.n')
      const counts = $('.count')
      const letters = $('.letter')
      const clock = { t: 0 }
      const draw = () => {
        grades.forEach((g, k) => {
          tally[k].textContent = String(cells.filter((c, i) => c.bar === k && clock.t >= flipAt(i)).length)
          const h = heightAt(k, clock.t)
          // Each number rides on top of its bar, and each letter shows once there is room for it.
          counts[k].textContent = String(Math.round(filled(k, clock.t) * g.count))
          counts[k].style.transform = `translateY(${STUB - h}px)`
          counts[k].style.opacity = String(Math.min(1, Math.max(0, (clock.t - LEAVE) / 0.3)))
          letters[k].style.opacity = String(Math.min(1, Math.max(0, (h - 60) / 26)))
        })
      }
      draw()
      tl.to(clock, { t: FULL, duration: FULL, ease: 'none', onUpdate: draw }, 0)

      rise(tl, $('.head'), 0.1)
      rise(tl, $('.tally'), 1.2, { y: 12 })
      tl.to($('.tally'), { opacity: 0, duration: 0.4, immediateRender: false }, LEAVE + 0.2)
      $('.cell').forEach((el, i) => {
        const { from, bar: k } = cells[i]
        const up = 0.3 + ((from.row + from.col) / lastDiagonal) * 0.6
        tl.fromTo(el, { x: from.x, y: from.y, scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: BACK }, up)
        // Turned over: thin to its edge, change face, and open out again.
        const at = flipAt(i)
        tl.to(el, { scaleX: 0, duration: 0.12, ease: 'power1.in' }, at - 0.12)
        tl.set(el, { backgroundColor: GRADE_COLOURS[grades[k].symbol] ?? INK }, at)
        tl.set(el.firstChild, { opacity: 1 }, at)
        tl.to(el, { scaleX: 1, duration: 0.12, ease: 'power1.out' }, at)
        // Then into its bar, arriving at whatever height the bar has reached.
        const arrive = arrives.get(cells[i])!
        tl.to(el, { x: bars[k].x + w / 2 - size / 2, y: BASE - heightAt(k, arrive + GULP) - size / 2, scale: 0.45, duration: FLIGHT, ease: 'power2.in' }, arrive - FLIGHT)
        tl.to(el, { opacity: 0, duration: 0.08 }, arrive)
      })
      bars.forEach((b, k) => {
        // The bar grows a step for every tile it takes in.
        const fill = (p: number) => filled(k, LEAVE + p * (FULL - LEAVE))
        tl.to(bar[k], { height: b.h, y: BASE - b.h, duration: FULL - LEAVE, ease: fill }, LEAVE)
      })
      ticks(tl, 1.5, 1.7, (p) => p, 14)
      ticks(tl, LEAVE + FLIGHT, STREAM, (p) => p, 20)
      tl.call(sfx, ['slam'], FULL)
      pop(tl, $('.quip'), FULL + 0.4, 1.4)
      tl.call(sfx, ['happy'], FULL + 0.4)
    },
  }
}

/** The target: its centre, its rings from the outside in, and how far from the centre a miss lands. */
const EYE = { x: 195, y: 442 }
const RINGS = [{ r: 170, c: CREAM }, { r: 146, c: RED }, { r: 122, c: CREAM }, { r: 74, c: RED }]
const MISS = 98
const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** One shot per course, in the order thrown: every A in the bullseye, the rest around it. */
export function shots(a: number, of: number) {
  const spread = (i: number, n: number) => (n === 1 ? 0 : 58 * Math.sqrt((i + 0.5) / n))
  const hits = Array.from({ length: a }, (_, i) => ({ hit: true, x: EYE.x + Math.cos(i * GOLDEN) * spread(i, a), y: EYE.y + Math.sin(i * GOLDEN) * spread(i, a) }))
  const misses = Array.from({ length: of - a }, (_, i) => ({ hit: false, x: EYE.x + Math.cos(i * GOLDEN - 0.6) * MISS, y: EYE.y + Math.sin(i * GOLDEN - 0.6) * MISS }))
  // Misses are scattered through the run, and never thrown last if there is an A to finish on.
  const turns = new Set(misses.map((_, i) => Math.floor(((i + 0.5) * (of - (a ? 1 : 0))) / misses.length)))
  let h = 0
  let m = 0
  return Array.from({ length: of }, (_, i) => (turns.has(i) ? misses[m++] : hits[h++]))
}

export function mostAs(best: NonNullable<WrappedStats['mostAs']>): Omit<Scene, 'slot'> {
  const thrown = shots(best.a, best.of)
  const size = Math.min(38, Math.max(18, 110 / Math.sqrt(Math.max(1, best.a))))
  const sweep = best.a === best.of && best.of > 1
  const note = sweep ? 'MustAAAAAAArd' : best.a * 2 > best.of ? 'More A’s than not.' : 'Your A-est semester.'
  const when = `${best.level}L · ${ordinal(best.semester)} semester`
  const sweeps = best.sweeps ?? 0
  const others = sweep && sweeps > 1 ? `One of ${sweeps} straight-A semesters.` : ''
  const tiles = fillTiles([], (i) => dot(20 + i * 19, 560, CREAM))

  /** Each shot's landing. The last one hangs for a moment before it is thrown, and flies more slowly. */
  const gap = Math.min(0.5, 2.8 / best.of)
  const flight = (i: number) => (i === best.of - 1 ? 0.6 : 0.25)
  const lands = thrown.map((_, i) => (i === best.of - 1 ? 1.5 + (i - 1) * gap + 1.3 : 1.5 + i * gap))
  const land = lands[lands.length - 1] + 0.6

  return {
    id: 'most-as', dur: land + 4, rest: land + 2, bg: RED, fg: CREAM, tiles,
    label: `Your sharpest semester: ${best.level}L, ${ordinal(best.semester)} semester, ${best.a} ${best.a === 1 ? 'A' : 'A’s'} from ${best.of} ${best.of === 1 ? 'course' : 'courses'}. ${note} ${others}`,
    Back: () => <Texture src={letterA} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={CREAM} w={700} k="head">YOUR SHARPEST SEMESTER</T>
        <div className="a" style={{ left: 0, width: 390, top: 98, display: 'grid', placeItems: 'center' }}>
          <div className="score" style={{ border: '5px solid transparent', borderRadius: 18, padding: '0 22px 4px', font: "92px/1.15 'Anton'", color: CREAM, whiteSpace: 'pre' }}>
            <span className="n">0</span> / {best.of}
          </div>
        </div>
        <div className="a board" style={{ left: 0, top: 0, width: 390, height: 844, transformOrigin: `${EYE.x}px ${EYE.y}px` }}>
          {RINGS.map((ring) => (
            <div key={ring.r} className="a ring" style={{ left: EYE.x - ring.r, top: EYE.y - ring.r, width: ring.r * 2, height: ring.r * 2, borderRadius: '50%', background: ring.c, border: `3px solid ${INK}`, boxSizing: 'border-box' }} />
          ))}
          <div className="a ripple" style={{ left: EYE.x - 74, top: EYE.y - 74, width: 148, height: 148, borderRadius: '50%', border: `4px solid ${CREAM}`, opacity: 0 }} />
          {thrown.map((t, i) => (
            <div key={i} className="a shot" style={{ left: t.x - size / 2, top: t.y - size / 2, width: size, height: size, borderRadius: '50%', boxSizing: 'border-box', border: `2.5px solid ${INK}`, boxShadow: '0 3px 6px rgba(0,0,0,.35)', background: t.hit ? CREAM : INK, color: t.hit ? RED : CREAM, display: 'grid', placeItems: 'center', font: `${size * 0.6}px/1 'Anton'`, opacity: 0 }}>
              {t.hit ? 'A' : '✕'}
            </div>
          ))}
        </div>
        <T f="anton" s={38} y={638} c={INK} k="sem">{when.toUpperCase()}</T>
        <T f="bagel" s={30} y={708} c={CREAM} k="note">{note}</T>
        {others && <T f="sans" s={17} y={756} c={CREAM} w={700} k="others">{others}</T>}
      </>
    ),
    build({ $, tl }) {
      const count = $('.n')[0]
      const board = $('.board')[0]
      const clock = { t: 0 }
      const draw = () => { count.textContent = String(thrown.filter((t, i) => t.hit && clock.t >= lands[i]).length) }
      tl.to(clock, { t: land, duration: land, ease: 'none', onUpdate: draw }, 0)

      rise(tl, $('.head'), 0.1)
      $('.ring').forEach((el, i) => pop(tl, el, 0.3 + i * 0.1, 0.5))
      rise(tl, $('.score'), 0.9, { y: 14 })
      $('.shot').forEach((el, i) => {
        const at = lands[i] - flight(i)
        const last = i === best.of - 1
        // Thrown from where you are: large and near, then small and stuck in the board.
        tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.1 }, at)
        tl.fromTo(el, { scale: last ? 7 : 4.5, x: (i % 2 ? 1 : -1) * (last ? 30 : 90), y: 260 }, { scale: 1, x: 0, y: 0, duration: flight(i), ease: 'power2.in' }, at)
        tl.fromTo(board, { scale: thrown[i].hit ? (last ? 1.07 : 1.025) : 1.01 }, { scale: 1, duration: Math.min(0.25, gap), ease: 'power2.out', immediateRender: false }, lands[i])
        tl.call(sfx, [last ? 'slam' : thrown[i].hit ? 'pop' : 'tick'], lands[i])
      })
      tl.fromTo($('.ripple'), { opacity: 0.9, scale: 0.3 }, { opacity: 0, scale: 2.6, duration: 0.8, ease: 'power2.out', immediateRender: false }, lands[best.of - 1])

      // The score is stamped above the board, so every shot stays in view.
      tl.set($('.score'), { borderColor: CREAM }, land)
      tl.fromTo($('.score'), { scale: 1.8, rotation: -14 }, { scale: 1, rotation: -5, duration: 0.3, ease: 'power3.in', immediateRender: false }, land)
      tl.call(sfx, [sweep ? 'happy' : 'pop'], land + 0.3)
      rise(tl, $('.sem'), land + 0.5)
      pop(tl, $('.note'), land + 1, 1.4)
      if (others) rise(tl, $('.others'), land + 1.4)
    },
  }
}
