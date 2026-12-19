import diamonds from '../assets/diamonds.svg'
import { T, Texture, dot, fillTiles, fit, pop, rise, type Scene } from '../kit'
import { sfx } from '../sound'
import type { Programme } from '../stats'

const NAVY = '#07314F'
const CREAM = '#FFF5E1'
const TAN = '#B99B81'
const RED = '#E63A32'

/** What a student of each programme is on the way to being. Anything else is a "graduate". */
const BECOMING: [RegExp, string][] = [
  [/computer science/i, 'computer\nscientist.'],
  [/software engineering/i, 'software\nengineer.'],
  [/cyber ?security/i, 'security\nexpert.'],
  [/data science/i, 'data\nscientist.'],
  [/information technology/i, 'tech\nexpert.'],
]

export function programme(p: Programme): Omit<Scene, 'slot'> {
  const becoming = BECOMING.find(([match]) => match.test(p.name))?.[1] ?? 'graduate.'
  const tiles = fillTiles(
    [{ x: 24, y: 862, w: 342, h: 330, c: CREAM, r: 28 }, { x: 24, y: 918, w: 342, h: 12, c: RED }],
    (i) => dot(20 + i * 19, 732, CREAM),
  )
  const Field = ({ label, value, y }: { label: string; value: string; y: number }) => (
    <>
      <T f="anta" s={13} y={y} x={48} c={RED} k="row">{label}</T>
      <T f="sans" s={fit('Instrument Sans Variable', value, 24, 294)} y={y + 20} x={48} c={NAVY} w={700} k="row">{value}</T>
    </>
  )

  return {
    id: 'programme', dur: 8, rest: 4, bg: NAVY, fg: CREAM, tiles,
    label: `Your programme: ${p.name}, ${p.faculty}, ${p.level} level.`,
    Back: () => <Texture src={diamonds} />,
    Front: () => (
      <>
        <T f="anta" s={22} y={52} c={TAN} k="head">YOUR PROGRAMME</T>
        <T f="brico" s={56} y={106} x={32} c={CREAM} w={800} lh="60px" k="headline" style={{ fontVariationSettings: '"opsz" 14' }}>{`Meet the\nfuture\n${becoming}`}</T>
        <T f="anta" s={16} y={424} x={48} c={NAVY} k="id">MIVA OPEN UNIVERSITY</T>
        <Field label="PROGRAMME" value={p.name} y={498} />
        {p.faculty && <Field label="FACULTY" value={p.faculty} y={576} />}
        <T f="anta" s={13} y={654} x={48} c={RED} k="row">LEVEL</T>
        <T f="anton" s={34} y={672} x={48} c={NAVY} k="row">{p.level}L</T>
        <T f="bagel" s={30} y={758} c={TAN} k="quip">That’s you.</T>
      </>
    ),
    build({ $, tiles: [card, stripe], tl }) {
      rise(tl, $('.head'), 0.1)
      rise(tl, $('.headline'), 0.4, { y: 40 }, 0.6)
      // The card slides up from below the screen with its stripe and name.
      tl.to(card, { y: 402, duration: 0.7, ease: 'out' }, 1.3)
      tl.to(stripe, { y: 458, duration: 0.7, ease: 'out' }, 1.3)
      tl.fromTo($('.id'), { y: 460 }, { y: 0, duration: 0.7, ease: 'out' }, 1.3)
      tl.call(sfx, ['pop'], 1.5)
      $('.row').forEach((el, i) => rise(tl, el, 2 + Math.floor(i / 2) * 0.35, { y: 10 }, 0.3))
      pop(tl, $('.quip'), 3.3)
      tl.call(sfx, ['happy'], 3.3)
    },
  }
}
