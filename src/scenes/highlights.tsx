import asterisks from '../assets/asterisks.svg'
import zigzags from '../assets/zigzags.svg'
import { T, Texture, dot, fillTiles, fit, pop, rise, type Scene } from '../kit'
import { sfx } from '../sound'
import { ordinal, type CourseMark } from '../stats'

const FOREST = '#0A2614'
const LIME = '#D4F53C'
const CREAM = '#FFF5E1'
const MIDNIGHT = '#1F1147'
const LAVENDER = '#C9B8FF'
const TANGERINE = '#F26B2C'
const TRACK = '#2C1B60'

export function bestCourse(m: CourseMark): Omit<Scene, 'slot'> {
  const quip = m.symbol === 'A' ? 'Nailed it.' : m.symbol === 'B' ? 'Nicely done.' : 'Your top mark.'
  const tiles = fillTiles(
    [{ x: 24, y: 544, w: 342, h: 190, c: LIME, r: 28 }, { x: 270, y: 572, w: 76, h: 76, c: FOREST, r: 38 }],
    (i) => dot(20 + i * 19, 620, LIME),
  )

  return {
    id: 'best-course', dur: 8, rest: 4, bg: FOREST, fg: LIME, tiles,
    label: `Your best course was ${m.code}, ${m.name}, with ${m.score} out of 100.`,
    Back: () => <Texture src={asterisks} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={LIME} w={700} k="head">YOUR BEST COURSE</T>
        <T f="bagel" s={fit('Bagel Fat One', String(m.score), 230, 350)} y={86} c={LIME} lh="280px" k="score">{m.score}</T>
        <T f="sans" s={20} y={372} c={CREAM} w={700} k="out">out of 100</T>
        <T f="anton" s={fit('Anton', m.code, 68, 206)} y={444} x={48} c={FOREST} k="on-card">{m.code}</T>
        <T f="sans" s={fit('Instrument Sans Variable', m.name, 20, 290)} y={556} x={48} c={FOREST} w={700} k="on-card">{m.name}</T>
        <T f="anton" s={46} y={457} x={270} c={LIME} k="grade" style={{ width: 76, textAlign: 'center' }}>{m.symbol}</T>
        <T f="shrik" s={46} y={646} c={LIME} k="quip">{quip}</T>
        <T f="sans" s={18} y={726} c={CREAM} w={700} k="when">Taken in {m.level}L, {ordinal(m.semester)} semester</T>
      </>
    ),
    build({ $, tiles: [card, badge], tl }) {
      rise(tl, $('.head'), 0.1)
      pop(tl, $('.score'), 0.4, 1.7)
      tl.call(sfx, ['slam'], 0.55)
      rise(tl, $('.out'), 1.1)
      // The card and its badge wait low after the morph, then rise into place with their text.
      tl.to(card, { y: 424, duration: 0.6, ease: 'out' }, 1.5)
      tl.to(badge, { y: 452, duration: 0.6, ease: 'out' }, 1.5)
      rise(tl, $('.on-card'), 1.5, { y: 120 }, 0.6)
      tl.fromTo($('.grade'), { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'back' }, 2.1)
      tl.call(sfx, ['pop'], 2.15)
      pop(tl, $('.quip'), 2.7)
      tl.call(sfx, ['happy'], 2.7)
      rise(tl, $('.when'), 3.3)
    },
  }
}

export function toughestCourse(m: CourseMark): Omit<Scene, 'slot'> {
  const fill = Math.max(20, (326 * m.score) / 100)
  const tiles = fillTiles(
    [{ x: 32, y: 648, w: 326, h: 20, c: TRACK, r: 10 }, { x: 32, y: 648, w: 20, h: 20, c: TANGERINE, r: 10 }],
    (i) => dot(20 + i * 19, 658, TRACK),
  )

  return {
    id: 'toughest-course', dur: 8, rest: 4.6, bg: MIDNIGHT, fg: LAVENDER, tiles,
    label: `The one that fought back: ${m.code}, ${m.name}, ${m.score} out of 100. But you got through it.`,
    Back: () => <Texture src={zigzags} />,
    Front: () => (
      <>
        <T f="brico" s={40} y={52} c={LAVENDER} w={800} lh="46px" k="head" style={{ fontVariationSettings: '"opsz" 14' }}>{'THE ONE THAT\nFOUGHT BACK'}</T>
        <T f="anton" s={fit('Anton', m.code, 104, 358)} y={176} c={CREAM} k="code">{m.code}</T>
        <T f="sans" s={fit('Instrument Sans Variable', m.name, 18, 358)} y={338} c={LAVENDER} w={700} k="name">{m.name}</T>
        <T f="anton" s={200} y={376} c={TANGERINE} k="score">{m.score}</T>
        <T f="shrik" s={30} y={700} c={CREAM} k="quip">But you got through it.</T>
      </>
    ),
    build({ $, tiles: [, bar], tl }) {
      rise(tl, $('.head'), 0.1)
      rise(tl, $('.code'), 0.6, { x: -80 }, 0.5)
      rise(tl, $('.name'), 1.1)
      rise(tl, $('.score'), 1.8, { y: 60 }, 1)
      tl.to(bar, { width: fill, duration: 1.4, ease: 'io' }, 1.8)
      tl.call(sfx, ['slam'], 2.2)
      rise(tl, $('.quip'), 3.5)
      tl.call(sfx, ['pop'], 3.55)
    },
  }
}
