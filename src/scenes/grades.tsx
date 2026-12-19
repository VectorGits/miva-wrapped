import graphPaper from '../assets/graph-paper.svg'
import letterA from '../assets/letter-a.svg'
import { T, Texture, dot, fillTiles, pop, rise, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { ordinal, type WrappedStats } from '../stats'

const CREAM = '#FFF5E1'
const INK = '#2A1710'
const TOMATO = '#FF350F'
const RED = '#E63A32'
const BAR_COLOURS: Record<string, string> = { A: TOMATO, B: '#16587B', C: '#F26B2C', D: '#6A35A0', E: '#008080', F: INK }
const BASE = 676

export function breakdown(grades: NonNullable<WrappedStats['grades']>): Omit<Scene, 'slot'> {
  const total = grades.reduce((sum, g) => sum + g.count, 0)
  const most = Math.max(...grades.map((g) => g.count))
  // Up to three letters sit exactly as in Figma; more of them share the same width.
  const gap = grades.length > 3 ? 10 : 18
  const w = Math.min(98, (330 - gap * (grades.length - 1)) / grades.length)
  const left = (390 - w * grades.length - gap * (grades.length - 1)) / 2
  const bars = grades.map((g, i) => ({ ...g, x: left + i * (w + gap), h: Math.max(86, (420 * g.count) / most) }))
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: BASE - 28, w, h: 28, c: BAR_COLOURS[b.symbol] ?? INK, r: 14 })),
    (i) => dot(20 + i * 19, BASE, TOMATO),
  )
  const top = grades.reduce((a, b) => (b.count > a.count ? b : a)).symbol
  const quip = top === 'A' ? 'That’s a lot of A’s.' : top === 'B' ? 'Solid B territory.' : 'Every one counts.'
  const spoken = grades.map((g) => `${g.count} ${g.symbol}`).join(', ')

  return {
    id: 'grades', dur: 8, rest: 4, bg: CREAM, fg: INK, tiles, label: `Your grades across ${total} courses: ${spoken}. ${quip}`,
    Back: () => <Texture src={graphPaper} />,
    Front: () => (
      <>
        <T f="brico" s={48} y={50} c={INK} w={800} k="head" style={{ fontVariationSettings: '"opsz" 14' }}>YOUR GRADES</T>
        <T f="sans" s={20} y={114} c={INK} w={700} k="sub">{total} {total === 1 ? 'course' : 'courses'}. Here’s the mix.</T>
        {bars.map((b) => (
          <T key={b.symbol} f="anton" s={56} y={BASE - b.h - 86} x={b.x} c={INK} k="count" style={{ width: w, textAlign: 'center' }}>{b.count}</T>
        ))}
        {bars.map((b) => (
          <T key={b.symbol} f="anton" s={50} y={596} x={b.x} c={CREAM} k="letter" style={{ width: w, textAlign: 'center' }}>{b.symbol}</T>
        ))}
        <T f="shrik" s={34} y={714} c={TOMATO} k="quip">{quip}</T>
      </>
    ),
    build({ $, tiles: bar, tl }) {
      rise(tl, $('.head'), 0.1)
      rise(tl, $('.sub'), 0.5)
      bars.forEach((b, i) => {
        const at = 1.1 + i * 0.4
        tl.to(bar[i], { height: b.h, y: BASE - b.h, duration: 0.9, ease: 'out' }, at)
        rise(tl, $('.letter')[i], at + 0.5, { y: 16 }, 0.35)
        pop(tl, $('.count')[i], at + 0.75)
        tl.call(sfx, ['tick'], at + 0.75)
      })
      pop(tl, $('.quip'), 3.2, 1.4)
      tl.call(sfx, ['happy'], 3.2)
    },
  }
}

export function mostAs(best: NonNullable<WrappedStats['mostAs']>): Omit<Scene, 'slot'> {
  const shown = Math.min(best.a, 12)
  const tall = shown > 8 ? 64 : 76
  const spots: Tile[] = Array.from({ length: shown }, (_, i) => {
    const row = Math.floor(i / 4)
    const inRow = Math.min(4, shown - row * 4)
    return { x: (390 - (inRow * 78 - 10)) / 2 + (i % 4) * 78, y: (shown > 8 ? 420 : 438) + row * (tall + (shown > 8 ? 8 : 10)), w: 68, h: tall, c: CREAM, r: 16, o: 0 }
  })
  const tiles = fillTiles(spots, (i) => dot(20 + i * 19, 560, CREAM))
  const sweep = best.a === best.of && best.of > 1
  const note = sweep ? 'A clean sweep.' : best.a * 2 > best.of ? 'More A’s than not.' : 'Your A-est semester.'
  const count = `${best.a} ${best.a === 1 ? 'A' : 'A’s'} from ${best.of} ${best.of === 1 ? 'course' : 'courses'}`

  return {
    id: 'most-as', dur: 8, rest: 4.5, bg: RED, fg: CREAM, tiles,
    label: `Most A's in one semester: ${best.level}L, ${ordinal(best.semester)} semester, ${count}.`,
    Back: () => <Texture src={letterA} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={CREAM} w={700} k="head">MOST A’S IN ONE SEMESTER</T>
        <T f="anton" s={172} y={84} c={CREAM} k="level">{best.level}L</T>
        <T f="anton" s={50} y={338} c={INK} k="sem">{ordinal(best.semester).toUpperCase()} SEMESTER</T>
        {spots.map((s, i) => (
          <T key={i} f="anton" s={46} y={s.y + (s.h - 68) / 2} x={s.x} c={RED} k="an-a" style={{ width: s.w, textAlign: 'center' }}>A</T>
        ))}
        <T f="bagel" s={30} y={640} c={CREAM} k="count">{count}</T>
        <T f="sans" s={20} y={700} c={CREAM} w={700} k="note">{note}</T>
      </>
    ),
    build({ $, tiles: card, tl }) {
      rise(tl, $('.head'), 0.1)
      pop(tl, $('.level'), 0.4, 1.7)
      tl.call(sfx, ['slam'], 0.55)
      rise(tl, $('.sem'), 1.1)
      spots.forEach((_, i) => {
        const at = 1.6 + i * Math.min(0.16, 1.2 / shown)
        tl.fromTo(card[i], { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'back', immediateRender: false }, at)
        pop(tl, $('.an-a')[i], at, 0.4)
        tl.call(sfx, ['tick'], at)
      })
      rise(tl, $('.count'), 3)
      pop(tl, $('.note'), 3.6)
      tl.call(sfx, [sweep ? 'happy' : 'pop'], 3.6)
    },
  }
}
