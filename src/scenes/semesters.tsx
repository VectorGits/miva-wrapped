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
/** How tall every bar stands while you guess. */
const GUESS = 440
/** How tall a 5.00 grows at the reveal. */
const FULL = 330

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

/** Marks the bar you tapped, under its level, where it never covers a number. */
const Flag = ({ x, hidden }: { x: number; hidden?: boolean }) => (
  <div className="a flag" style={{ left: Math.min(Math.max(x - 45, 6), 294), top: 741, width: 90, textAlign: 'center', opacity: hidden ? 0 : 1 }}>
    <div style={{ width: 0, height: 0, margin: '0 auto', border: '7px solid transparent', borderTop: 0, borderBottomColor: MERINO }} />
    <div style={{ background: MERINO, color: BLUE, borderRadius: 6, font: "14px 'Anton'", letterSpacing: '.04em', lineHeight: '24px' }}>YOUR GUESS</div>
  </div>
)

const spoken = (s: SemesterStat) => `${s.level}L, ${ordinal(s.semester)} semester`

export function guessCard(stats: WrappedStats): Omit<Scene, 'slot'> {
  const { w, bars, levels } = barLayout(stats.semesters)
  // Confetti from the last card lands as the bars.
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: FLOOR - GUESS, w, h: GUESS, c: ROCK, r: 8 })),
    (i) => dot(20 + i * 19, FLOOR, ROCK),
  )

  return {
    id: 'guess', dur: 0, quiz: true, rest: 2, bg: BLUE, fg: MERINO, label: 'Which was your best semester? Tap your guess.', tiles,
    Back: () => <img className="texture" src={questions} alt="" style={{ left: -38.6, top: -6.73, opacity: 0.45 }} />,
    Front: ({ answer }) => {
      const pick = (i: number, el: HTMLElement) => {
        const stage = el.closest('.stage')!
        if (stage.querySelector('.bar-hit[data-picked]')) return
        el.dataset.picked = ''
        const bar = [stage.querySelectorAll('.tile')[i], stage.querySelectorAll('.bar-text')[i]]
        // Nothing here says whether you are right: that is for the next card.
        sfx('pop')
        gsap.killTweensOf(bar)
        gsap.to(bar[0], { backgroundColor: MERINO, duration: 0.15 })
        gsap.to(bar, { keyframes: { scale: [1, 1.08, 1] }, duration: 0.4 })
        const flag = stage.querySelector<HTMLElement>('.flag')!
        flag.style.left = `${Math.min(Math.max(bars[i].x + w / 2 - 45, 6), 294)}px`
        gsap.fromTo(flag, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.3, ease: BACK })
        setTimeout(() => answer(i), 700)
      }
      return (
        <>
          <T f="sans" s={22} y={52} x={24} c={ROCK} w={700} k="tap">Tap your guess</T>
          <T f="brico" s={46} y={96} x={24} c={MERINO} w={800} lh={1.18} k="ask" style={{ fontVariationSettings: '"opsz" 96' }}>{'Which was your\nbest semester?'}</T>
          {bars.map((b, i) => (
            <div key={i} className="a bar-text" style={{ left: b.x, top: FLOOR - GUESS, width: w, height: GUESS, color: BLUE }}>
              <span style={{ position: 'absolute', bottom: 8, left: 0, width: w, textAlign: 'center', font: "22px 'Anton'" }}>{b.semester}</span>
            </div>
          ))}
          {bars.map((b, i) => (
            <button
              key={i} className="a bar-hit" aria-label={spoken(b)} style={{ left: b.x - 2, top: FLOOR - GUESS, width: w + 4, height: GUESS + 40, borderRadius: 8, pointerEvents: 'auto' }}
              onPointerDown={(e) => e.stopPropagation()} onClick={(e) => pick(i, e.currentTarget)}
            />
          ))}
          <Levels levels={levels} />
          <Flag x={0} hidden />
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
  function height(gpa: number) {
    return Math.max(12, (gpa / 5) * FULL)
  }
  const mark = LEVEL_WORDMARKS[`${top.level}L`] ?? LEVEL_WORDMARKS['100L']
  /** Every semester that reached the top GPA. */
  const tied = bars.flatMap((b, i) => (b.gpa === top.gpa ? [i] : []))
  const note = tied.length > 1
    ? top.gpa >= 5 ? `${tied.length} perfect semesters!` : `${top.gpa.toFixed(2)}, ${tied.length} times over.`
    : top.gpa >= 5 ? 'A perfect score. Frame it.'
    : top.gpa >= 4.5 ? 'Straight-up brilliant.'
    : top.gpa >= 3.5 ? 'You were locked in.'
    : 'Your strongest run yet.'
  // The callout sits right on the winning bar, kept inside the card while its pointer stays on the bar.
  const centre = bars[best].x + w / 2
  const box = { w: 188, h: 132, left: Math.min(Math.max(centre - 94, 12), 190) }
  const boxTop = FLOOR - height(top.gpa) - 38 - 16 - box.h
  const markW = 150
  const tiles = fillTiles(
    bars.map((b) => ({ x: b.x, y: FLOOR - 12, w, h: 12, c: ROCK, r: 6 })),
    (i) => dot(20 + i * 19, FLOOR, ROCK),
  )

  const gap = Math.min(0.2, 1.4 / bars.length)
  const winAt = LANDED + (bars.length - 1) * gap + 0.9
  const land = winAt + 0.9

  return {
    id: 'best-semester', dur: land + 4.4, rest: land + 2, bg: BLUE, fg: MERINO, label: `Your best semester was ${spoken(top)}, with a GPA of ${top.gpa.toFixed(2)}. ${tied.length > 1 ? note : ''}`, tiles,
    Back: () => <img className="texture" src={sparkles} alt="" style={{ left: -10.68, top: -22.04 }} />,
    Front: ({ guess }) => (
      <>
        <T f="sans" s={20} y={50} c={ROCK} w={700} k="head">YOUR BEST SEMESTER</T>
        <div className="a" style={{ left: 0, width: 390, top: 92, display: 'grid', placeItems: 'center' }}>
          <div className="verdict" data-sound={guess === null ? 'pop' : stats.semesters[guess].gpa === top.gpa ? 'right' : 'wrong'} style={{ border: `4px solid ${MERINO}`, borderRadius: 10, padding: '2px 18px 4px', font: "34px 'Anton'", color: MERINO, whiteSpace: 'pre' }}>
            {guess === null ? 'DID YOU GUESS IT?' : stats.semesters[guess].gpa === top.gpa ? 'YOU CALLED IT!' : 'NOT QUITE!'}
          </div>
        </div>
        <div className="a callout" style={{ left: box.left, top: boxTop, width: box.w, height: box.h + 16, transformOrigin: `${centre - box.left}px 100%` }}>
          <svg className="a" width={box.w} height={box.h + 16} style={{ left: 0, top: 0, overflow: 'visible' }}>
            <rect width={box.w} height={box.h} rx={14} fill={MERINO} />
            <path d={`M${centre - box.left - 14} ${box.h - 1}h28l-14 17Z`} fill={MERINO} />
          </svg>
          <svg className="a" viewBox={`0 -126 ${mark.x2 + 2} 127`} width={markW} height={(127 * markW) / (mark.x2 + 2)} style={{ left: (box.w - markW) / 2, top: 12 }}>
            <path d={mark.d} fill={BLUE} />
          </svg>
          <div className="t" style={{ left: 0, width: box.w, bottom: 22, textAlign: 'center', font: "24px 'Anton'", color: BLUE }}>{ordinal(top.semester).toUpperCase()} SEMESTER</div>
        </div>
        {bars.map((b, i) => (
          <T key={i} f="anton" s={22} y={FLOOR - 37} x={b.x} c={BLUE} k="num" style={{ width: w, textAlign: 'center' }}>{b.semester}</T>
        ))}
        {bars.map((b, i) => (
          <T key={i} f="anton" s={w < 38 ? 15 : 19} y={FLOOR - 12 - 32} x={b.x - 10} c={MERINO} k="val" style={{ width: w + 20, textAlign: 'center' }}>0.00</T>
        ))}
        <Levels levels={levels} />
        {guess !== null && <Flag x={bars[guess].x + w / 2} />}
        <T f="sans" s={20} y={786} c={MERINO} w={700} k="note">{note}</T>
      </>
    ),
    build({ $, tiles: bar, tl }) {
      tl.fromTo($('.head'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 0.2)
      tl.fromTo([...$('.num'), ...$('.val')], { opacity: 0 }, { opacity: 1, duration: 0.2 }, LANDED)
      const order = [...bars.keys()].filter((i) => i !== best).concat(best)
      order.forEach((i, turn) => {
        const winner = i === best
        const at = winner ? winAt : LANDED + turn * gap
        const length = winner ? 0.9 : 0.6
        const h = height(bars[i].gpa)
        // The winner overshoots and settles; the others simply arrive.
        const ease = winner ? 'back.out(2.2)' : OUT
        tl.to(bar[i], { height: h, y: FLOOR - h, borderRadius: 8, duration: length, ease }, at)
        const label = $('.val')[i]
        tl.fromTo(label, { y: 0 }, { y: 12 - h, duration: length, ease }, at)
        for (let step = 1; step <= 8; step++) {
          tl.call(() => { label.textContent = ((bars[i].gpa * step) / 8).toFixed(2) }, [], at + step * (length / 10))
        }
        tl.call(sfx, ['tick'], at + 0.1)
      })
      tl.to(tied.map((i) => bar[i]), { backgroundColor: MERINO, duration: 0.2 }, land)
      tl.to(bar[best], { keyframes: { scaleX: [1, 1.3, 1] }, duration: 0.6, ease: 'sine.inOut' }, land)
      tl.fromTo($('.callout'), { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.5, ease: BACK }, land)
      tl.call(sfx, ['slam'], land + 0.1)
      tl.fromTo($('.verdict'), { opacity: 0, scale: 3, rotation: -14 }, { opacity: 1, scale: 1, rotation: -5, duration: 0.3, ease: 'power3.in' }, land + 0.9)
      // Only the card knows what was guessed, so the sound is read off the stamp when it lands.
      const stamp = $('.verdict')[0]
      tl.call(() => sfx(stamp.dataset.sound as 'pop' | 'right' | 'wrong'), [], land + 1.2)
      tl.fromTo($('.note'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, land + 1.5)
    },
  }
}
