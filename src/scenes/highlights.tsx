import asterisks from '../assets/asterisks.svg'
import zigzags from '../assets/zigzags.svg'
import { T, Texture, dot, fillTiles, fit, rise, type Ctx, type Scene } from '../kit'
import { sfx } from '../sound'
import { ordinal, type CourseMark } from '../stats'
import { INK, Stroke, Writing } from './pen'

const FOREST = '#0A2614'
const LIME = '#D4F53C'
const MIDNIGHT = '#1F1147'
const LAVENDER = '#C9B8FF'
const PAPER = '#FBF6E9'
const TYPE = '#1C1C28'

/** The sheet of paper. It is one tile, so it can fly in from the card before. */
const SHEET = { x: 24, y: 100, w: 342, h: 660 }
const sheetTiles = (rot: number) => fillTiles([{ ...SHEET, c: PAPER, r: 6, rot }], (i) => dot(20 + i * 19, 430, PAPER))

/** Creases across a sheet that has been screwed up and flattened out again: shaded facets and their folds. */
const FACETS: [string, string][] = [
  ['24,100 150,100 96,232', 'rgb(0 0 0 / 0.07)'], ['150,100 366,100 262,196', 'rgb(0 0 0 / 0.03)'],
  ['96,232 262,196 190,356', 'rgb(0 0 0 / 0.09)'], ['262,196 366,100 366,318', 'rgb(0 0 0 / 0.11)'],
  ['24,100 96,232 24,372', 'rgb(0 0 0 / 0.02)'], ['24,372 96,232 190,356', 'rgb(0 0 0 / 0.05)'],
  ['190,356 366,318 292,492', 'rgb(0 0 0 / 0.04)'], ['24,372 190,356 108,536', 'rgb(0 0 0 / 0.1)'],
  ['108,536 292,492 208,640', 'rgb(0 0 0 / 0.08)'], ['292,492 366,318 366,608', 'rgb(0 0 0 / 0.02)'],
  ['24,372 108,536 24,652', 'rgb(0 0 0 / 0.04)'], ['108,536 208,640 90,760', 'rgb(0 0 0 / 0.03)'],
  ['208,640 366,608 276,760', 'rgb(0 0 0 / 0.1)'], ['24,652 108,536 90,760', 'rgb(0 0 0 / 0.09)'],
]

/** What is printed and written on the sheet, turned to match it. */
function Script({ m, score, crumpled, rot, children }: { m: CourseMark; score: number; crumpled?: boolean; rot: number; children: React.ReactNode }) {
  return (
    <div className="a paper" style={{ left: 0, top: 0, width: 390, height: 844, transformOrigin: `195px ${SHEET.y + SHEET.h / 2}px`, transform: `rotate(${rot}deg)` }}>
      <svg className="a printed" width="390" height="844" style={{ left: 0, top: 0 }}>
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={SHEET.x} x2={SHEET.x + SHEET.w} y1={276 + i * 34} y2={276 + i * 34} stroke="#B9D3EA" strokeWidth={1.2} />
        ))}
        <line x1={60} x2={60} y1={SHEET.y} y2={SHEET.y + SHEET.h} stroke="#EE9C96" strokeWidth={1.5} />
      </svg>
      <T f="anton" s={fit('Anton', m.code, 62, 278)} y={122} x={74} c={TYPE} k="code">{m.code}</T>
      <T f="sans" s={fit('Instrument Sans Variable', m.name, 18, 266)} y={214} x={74} c={TYPE} w={700} k="name">{m.name}</T>
      <T f="sans" s={14} y={242} x={74} c="#6B6B78" w={600} k="term">{m.level}L, {ordinal(m.semester)} semester</T>
      <svg className="a" width="390" height="844" style={{ left: 0, top: 0 }}>
        <Writing text={String(score)} x={198} y={320} height={170} pen={13} k="score-ink" />
        <Writing text="/100" x={240} y={528} height={54} pen={5} k="of-ink" />
        {children}
      </svg>
      {crumpled && (
        <svg className="a" width="390" height="844" style={{ left: 0, top: 0 }}>
          {FACETS.map(([points, fill], i) => (
            <polygon key={i} points={points} fill={fill} stroke="rgb(255 255 255 / 0.45)" strokeWidth={1} />
          ))}
        </svg>
      )}
      <div
        className="a grade"
        style={{
          left: 264, top: 664, width: 82, height: 82, border: `6px solid ${INK}`, borderRadius: 14, color: INK,
          fontFamily: 'Anton', fontSize: 52, lineHeight: '68px', textAlign: 'center',
        }}
      >
        {m.symbol}
      </div>
    </div>
  )
}

/** Writes the strokes matching a selector one after another, spread over `length` seconds. */
function write({ $, tl }: Ctx, selector: string, at: number, length: number) {
  const strokes = $(selector)
  const each = length / Math.max(1, strokes.length)
  strokes.forEach((stroke, i) => {
    tl.to(stroke, { strokeDashoffset: 0, duration: each, ease: 'power1.inOut' }, at + i * each)
    tl.call(sfx, ['tick'], at + i * each)
  })
}

/** The paper arrives, the course is read out, and the score is written on. */
function open(ctx: Ctx) {
  const { $, tl } = ctx
  rise(tl, $('.head'), 0.1)
  tl.fromTo($('.printed'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.85)
  rise(tl, $('.code'), 1, { x: -40 })
  rise(tl, $('.name'), 1.15, { x: -40 })
  rise(tl, $('.term'), 1.3, { x: -40 })
  write(ctx, '.score-ink', 1.8, 1)
  write(ctx, '.of-ink', 2.9, 0.5)
}

/** The grade comes down like a rubber stamp and jolts the page. */
function stamp({ $, tiles: [sheet], tl }: Ctx, at: number) {
  tl.fromTo($('.grade'), { opacity: 0, scale: 3.2, rotation: -30 }, { opacity: 0.92, scale: 1, rotation: -12, duration: 0.22, ease: 'power3.in' }, at)
  tl.call(sfx, ['slam'], at + 0.2)
  tl.to([sheet, ...$('.paper')], { x: '+=8', duration: 0.05, ease: 'none', yoyo: true, repeat: 3 }, at + 0.22)
}

/** What the pen scribbles under the score of the best course. Only letters the pen can write. */
export function bestNote(score: number): string {
  if (score >= 90) return 'you ate that'
  if (score >= 80) return 'nice one'
  if (score >= 70) return 'a solid a'
  if (score >= 60) return 'best you had'
  if (score >= 50) return 'up and up'
  return 'a start'
}

export function bestCourse(m: CourseMark): Omit<Scene, 'slot'> {
  const note = bestNote(m.score)
  return {
    id: 'best-course', dur: 8.2, rest: 6.4, bg: FOREST, fg: LIME, tiles: sheetTiles(1.2),
    label: `Your best course was ${m.code}, ${m.name}, with ${m.score} out of 100. ${note[0].toUpperCase()}${note.slice(1)}.`,
    Back: () => <Texture src={asterisks} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={LIME} w={700} k="head">YOUR BEST COURSE</T>
        <Script m={m} score={m.score} rot={1.2}>
          {/* A ring round the score that overshoots where it started, then two lines under it. */}
          <Stroke d="M256 300C150 262 52 318 56 408C60 500 176 530 262 508C350 484 364 372 300 318C270 292 222 284 180 292" width={6} k="ring-ink" />
          <Stroke d="M178 594C220 588 262 592 306 584" width={5} k="line-ink" />
          <Stroke d="M188 608C226 602 264 606 300 600" width={5} k="line-ink" />
          <Writing text={note} x={176} y={626} height={50} pen={4.5} k="note-ink" />
        </Script>
      </>
    ),
    build(ctx) {
      open(ctx)
      write(ctx, '.ring-ink', 3.5, 0.7)
      write(ctx, '.line-ink', 4.25, 0.45)
      write(ctx, '.note-ink', 4.85, 1)
      stamp(ctx, 6)
    },
  }
}

/** What the pen scribbles under the score of the hardest course. Only letters the pen can write. */
export function toughNote(score: number): string {
  if (score >= 70) return 'still an a'
  if (score >= 60) return 'not bad at all'
  if (score >= 50) return 'but you passed'
  if (score >= 45) return 'close call'
  return 'by a hair'
}

export function toughestCourse(m: CourseMark): Omit<Scene, 'slot'> {
  const note = toughNote(m.score)
  return {
    id: 'toughest-course', dur: 8.5, rest: 6.2, bg: MIDNIGHT, fg: LAVENDER, tiles: sheetTiles(-2.6),
    label: `The one that fought back: ${m.code}, ${m.name}, ${m.score} out of 100. ${note[0].toUpperCase()}${note.slice(1)}.`,
    Back: () => <Texture src={zigzags} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={LAVENDER} w={700} k="head">THE ONE THAT FOUGHT BACK</T>
        <Script m={m} score={m.score} rot={-2.6} crumpled>
          <Writing text={note} x={198} y={594} height={55} pen={4.5} k="note-ink" />
          <Stroke d="M62 672C120 664 170 670 236 658" width={5} k="line-ink" />
        </Script>
      </>
    ),
    build(ctx) {
      open(ctx)
      write(ctx, '.note-ink', 3.6, 1.6)
      write(ctx, '.line-ink', 5.25, 0.25)
      stamp(ctx, 5.7)
    },
  }
}
