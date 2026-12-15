import { LEVEL_WORDMARKS } from '../assets/level-wordmarks'
import questions from '../assets/questions.svg'
import sparkles from '../assets/sparkles.svg'
import { BACK, LANDED, OUT, T, dot, fillTiles, type Scene } from '../kit'
import { gsap } from 'gsap'
import { sfx } from '../sound'
import { bestSemester, ordinal, type SemesterStat, type WrappedStats } from '../stats'

const BLUE = '#16587B'
const ROCK = '#84B3CE'
const MERINO = '#F5EEDD'
const FLOOR = 700
const FULL = 220

/** Two bar slots per level. With four levels this gives exactly the Figma positions. */
export function barLayout(list: SemesterStat[]) {
  const levels = [...new Set(list.map((s) => s.level))]
  const w = levels.length > 4 ? 30 : 38
  const pair = w * 2 + 4
  const pitch = levels.length > 1 ? Math.min((358 - pair) / (levels.length - 1), 120) : 0
  const start = (390 - pair - pitch * (levels.length - 1)) / 2
  return {
    w,
    bars: list.map((s) => ({ ...s, x: start + levels.indexOf(s.level) * pitch + (s.semester - 1) * (w + 4) })),
    levels: levels.map((level, i) => ({ level, cx: start + i * pitch + pair / 2 })),
  }
}

const Levels = ({ levels }: { levels: { level: number; cx: number }[] }) => (
  <>
    {levels.map(({ level, cx }) => (
      <T key={level} f="anta" s={22} y={712} x={cx - 40} c={MERINO} k="level" style={{ width: 80, textAlign: 'center' }}>{level}L</T>
    ))}
  </>
)

const spoken = (s: SemesterStat) => `${s.level}L, ${ordinal(s.semester)} semester`

export function guessCard(stats: WrappedStats): Omit<Scene, 'slot'> {
  const { w, bars, levels } = barLayout(stats.semesters)
  const best = bestSemester(stats.semesters)
  // Confetti from the last card lands as the bars.
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: FLOOR - FULL, w, h: FULL, c: ROCK, r: 8 })),
    (i) => dot(20 + i * 19, FLOOR, ROCK),
  )

  return {
    id: 'guess', dur: 0, quiz: true, rest: 2, bg: BLUE, fg: MERINO, label: 'Which was your best semester? Tap your guess.', tiles,
    Back: () => <img src={questions} alt="" style={{ left: -38.6, top: -6.73 }} />,
    Front: ({ answer }) => {
      const pick = (i: number, el: HTMLElement) => {
        const stage = el.closest('.stage')!
        if (stage.querySelector('.bar-hit[data-picked]')) return
        el.dataset.picked = ''
        const right = stats.semesters[i].gpa === stats.semesters[best].gpa
        const bar = [stage.querySelectorAll('.tile')[i], stage.querySelectorAll('.bar-text')[i]]
        sfx(right ? 'right' : 'wrong')
        gsap.killTweensOf(bar)
        gsap.to(bar[0], { backgroundColor: MERINO, duration: 0.15 })
        gsap.to(bar, right
          ? { keyframes: { scale: [1, 1.14, 1] }, duration: 0.4 }
          : { keyframes: { rotation: [0, -7, 7, -5, 5, -2, 0] }, duration: 0.5 })
        setTimeout(() => answer(i), right ? 450 : 650)
      }
      return (
        <>
          <T f="sans" s={22} y={52} x={24} c={ROCK} w={700} k="tap">Tap your guess</T>
          <T f="brico" s={210} y={100} x={24} c={MERINO} w={800} lh={1} k="trim mark-q" style={{ fontVariationSettings: '"opsz" 14' }}>?</T>
          <T f="brico" s={46} y={312} x={24} c={MERINO} w={800} lh={1.18} k="ask" style={{ fontVariationSettings: '"opsz" 96' }}>{'Which was your\nbest semester?'}</T>
          {bars.map((b, i) => (
            <div key={i} className="a bar-text" style={{ left: b.x, top: FLOOR - FULL, width: w, height: FULL, color: BLUE }}>
              <span style={{ position: 'absolute', bottom: 14, left: 0, width: w, display: 'grid', placeItems: 'center', writingMode: 'vertical-rl', rotate: '180deg', font: "18px 'Anton'", letterSpacing: '.06em' }}>
                SEMESTER {b.semester}
              </span>
            </div>
          ))}
          {bars.map((b, i) => (
            <button
              key={i} className="a bar-hit" aria-label={spoken(b)} style={{ left: b.x - 2, top: FLOOR - FULL, width: w + 4, height: FULL + 44, borderRadius: 8, pointerEvents: 'auto' }}
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => pick(i, e.currentTarget)}
            />
          ))}
          <Levels levels={levels} />
          <button
            className="a skip" style={{ left: 291, top: 782, padding: '8px 14px', fontWeight: 700, fontSize: 18, color: ROCK, whiteSpace: 'pre', pointerEvents: 'auto' }}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => answer(null)}
          >
            {'Skip  →'}
          </button>
        </>
      )
    },
    build({ $, tiles: bar, tl }) {
      tl.fromTo($('.tap'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.2)
      tl.fromTo($('.mark-q'), { scale: 0 }, { scale: 1, duration: 0.6, ease: BACK }, 0.3)
      tl.call(sfx, ['pop'], 0.4)
      tl.to($('.mark-q'), { keyframes: { rotation: [0, -9, 7, -5, 3, 0] }, duration: 1.2 }, 1.1)
      tl.fromTo($('.ask'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, 0.5)
      tl.fromTo([...$('.level'), ...$('.skip')], { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.8)
      tl.fromTo($('.bar-text'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, LANDED - 0.1)
      // A "pick me" ripple that keeps coming back until there is an answer.
      const ripple = gsap.timeline({ repeat: -1, repeatDelay: 1.4 })
      $('.bar-text').forEach((text, i) => {
        ripple.to([bar[i], text], { keyframes: { y: ['+=0', '-=16', '+=16'] }, duration: 0.45, ease: 'sine.inOut' }, i * 0.12)
      })
      tl.add(ripple, 2.6)
    },
  }
}

export function reveal(stats: WrappedStats): Omit<Scene, 'slot'> {
  const { w, bars, levels } = barLayout(stats.semesters)
  const best = bestSemester(stats.semesters)
  const top = stats.semesters[best]
  const height = (gpa: number) => Math.max(12, (gpa / 5) * FULL)
  const mark = LEVEL_WORDMARKS[`${top.level}L`] ?? LEVEL_WORDMARKS['100L']
  const note = top.gpa >= 5 ? 'A perfect 5.00. Frame it.'
    : top.gpa >= 4.5 ? `${top.gpa.toFixed(2)}. Straight-up brilliant.`
    : top.gpa >= 3.5 ? `${top.gpa.toFixed(2)}. You were locked in.`
    : `${top.gpa.toFixed(2)}. Your strongest run yet.`
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: FLOOR - 12, w, h: 12, c: ROCK, r: 6 })),
    (i) => dot(20 + i * 19, FLOOR, ROCK),
  )

  return {
    id: 'best-semester', dur: 8, rest: 6, bg: BLUE, fg: MERINO, label: `Your best semester was ${spoken(top)}, with a GPA of ${top.gpa.toFixed(2)}.`, tiles,
    Back: () => <img src={sparkles} alt="" style={{ left: -10.68, top: -22.04 }} />,
    Front: ({ guess }) => (
      <>
        <T f="sans" s={20} y={50} c={ROCK} w={700} k="head">YOUR BEST SEMESTER</T>
        <svg className="a big" viewBox={`0 -126 ${mark.x2 + 2} 127`} width={mark.x2 + 2} height="127" style={{ left: top.level === 100 ? (388 - mark.x2) / 2 : 62, top: 115 }}>
          <path d={mark.d} fill={MERINO} />
        </svg>
        <T f="anton" s={52} y={332} c={ROCK} k="sem">{ordinal(top.semester).toUpperCase()} SEMESTER</T>
        <T f="sans" s={20} y={416} c={MERINO} w={700} k="note">{note}</T>
        {bars.map((b, i) => (
          <T key={i} f="anton" s={22} y={FLOOR - 37} x={b.x} c={BLUE} k="num" style={{ width: w, textAlign: 'center' }}>{b.semester}</T>
        ))}
        {bars.map((b, i) => (
          <T key={i} f="anton" s={19} y={FLOOR - 12 - 32} x={b.x - 10} c={MERINO} k="val" style={{ width: w + 20, textAlign: 'center' }}>0.00</T>
        ))}
        <Levels levels={levels} />
        <T f="sans" s={22} y={778} c={ROCK} w={700} k="foot">
          {guess === null ? 'Did you guess it?' : stats.semesters[guess].gpa === top.gpa ? 'You called it!' : `You picked ${spoken(stats.semesters[guess])}`}
        </T>
      </>
    ),
    build({ $, tiles: bar, tl }) {
      tl.fromTo($('.head'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 0.2)
      tl.fromTo([...$('.num'), ...$('.val')], { opacity: 0 }, { opacity: 1, duration: 0.2 }, LANDED)
      const gap = Math.min(0.22, 1.6 / bars.length)
      bars.forEach((b, i) => {
        const at = LANDED + i * gap
        const h = height(b.gpa)
        tl.to(bar[i], { height: h, y: FLOOR - h, borderRadius: 8, duration: 0.7, ease: OUT }, at)
        const label = $('.val')[i]
        tl.fromTo(label, { y: 0 }, { y: 12 - h, duration: 0.7, ease: OUT }, at)
        for (let s = 1; s <= 8; s++) {
          tl.call(() => { label.textContent = ((b.gpa * s) / 8).toFixed(2) }, [], at + s * 0.07)
        }
        tl.call(sfx, ['tick'], at + 0.1)
      })
      tl.to(bar[best], { backgroundColor: MERINO, duration: 0.2 }, 3.3)
      tl.to(bar[best], { keyframes: { scaleX: [1, 1.3, 1] }, duration: 0.6, ease: 'sine.inOut' }, 3.3)
      tl.fromTo($('.big'), { opacity: 0, scale: 2.2 }, { opacity: 1, scale: 1, duration: 0.45, ease: BACK }, 3.6)
      tl.call(sfx, ['slam'], 3.75)
      tl.fromTo($('.sem'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: BACK }, 4)
      tl.fromTo($('.note'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 4.5)
      tl.fromTo($('.foot'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 5)
    },
  }
}
