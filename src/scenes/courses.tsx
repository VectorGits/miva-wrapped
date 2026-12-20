import { BACK, OUT, T, dot, fillTiles, fit, rise, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'
import { FlipCounter, flipper } from './flip'
import { FPS, pilePlan } from './pile'

const TEAL = '#008080'
const BEIGE = '#F5F5DC'
const GOLD = '#FFCB3C'
const MAROON = '#4D1418'

/** What a course code's prefix stands for. An unlisted one is shown as it is. */
const SUBJECTS: Record<string, string> = {
  COS: 'Computer Science', CSC: 'Computer Science', SEN: 'Software Engineering', MTH: 'Mathematics',
  GST: 'General Studies', PHY: 'Physics', IFT: 'Information Technology', ENT: 'Entrepreneurship',
  INS: 'Information Systems', CYB: 'Cyber Security', DTS: 'Data Science', STA: 'Statistics', ICT: 'ICT',
}
const subject = (code: string) => SUBJECTS[code.split(' ')[0]] ?? code.split(' ')[0]

/** When the first block appears and how long they keep coming. */
const FIRST = 0.3
const POUR = 3.8
/** The heap has come to rest by now and is frozen here. */
const SETTLED = 6.3

export function courses(stats: WrappedStats): Omit<Scene, 'slot'> {
  const codes = stats.codes.length ? stats.codes : ['MIVA']
  const n = codes.length
  const counts = new Map<string, number>()
  for (const code of codes) counts.set(subject(code), (counts.get(subject(code)) ?? 0) + 1)
  const [top, most] = [...counts].sort((a, b) => b[1] - a[1])[0]
  const mostly = most > 1 ? `Mostly ${top}: ${most} of them.` : ''

  // Slow drops at first, then they come faster and faster.
  const drops = codes.map((_, i) => FIRST + POUR * (n > 1 ? (i / (n - 1)) ** 0.55 : 0))
  const lit = (code: string) => most > 1 && subject(code) === top
  // Worked out a little at a time while the earlier cards play, and kept, so going back replays the very same fall.
  const work = pilePlan(drops, SETTLED)
  // The tests build the cards without a browser, where there is nothing to prepare for.
  const prepare = () => {
    if (!work(6)) setTimeout(prepare, 16)
  }
  if (typeof window !== 'undefined') setTimeout(prepare, 1500)

  // Like a real flap board it keeps a leading zero: 00, 01, 02 and up.
  const digits = Math.max(2, String(stats.courses).length)
  const size = digits > 2 ? { w: 100, h: 168 } : { w: 122, h: 196 }

  const tiles = fillTiles([], (i) => dot(20 + i * 19, 794, BEIGE))

  return {
    id: 'courses', dur: 9.5, rest: 8.2, bg: TEAL, fg: BEIGE, tiles,
    label: `You took on ${stats.courses} courses. ${mostly}`,
    Front: () => (
      <>
        <T f="anton" s={40} y={44} c={BEIGE} k="head">YOU TOOK ON</T>
        <FlipCounter digits={digits} size={size} y={104} notch={TEAL} k="count" />
        <T f="anton" s={46} y={308} c={GOLD} lh={1.1} k="word">{stats.courses === 1 ? 'COURSE' : 'COURSES'}</T>
        {mostly && <T f="sans" s={fit('Instrument Sans Variable', mostly, 19, 350)} y={368} c={BEIGE} w={700} k="mostly">{mostly}</T>}
        {codes.map((code, i) => (
          // The outer element is placed by the physics; the inner one is free to light up.
          <div key={i} className="a block" style={{ left: 0, top: 0 }}>
            <div className={'face' + (lit(code) ? ' top' : '')} style={{ borderRadius: 4, background: BEIGE, color: TEAL, fontFamily: 'Anton', textAlign: 'center', whiteSpace: 'nowrap' }}>
              {code}
            </div>
          </div>
        ))}
      </>
    ),
    build({ $, tl }) {
      const { w, h, frames, hits } = work(Infinity)!
      const blocks = $('.block')
      blocks.forEach((block) => {
        const face = block.firstElementChild as HTMLElement
        Object.assign(face.style, { width: `${w - 1}px`, height: `${h - 1}px`, lineHeight: `${h - 1}px`, fontSize: `${h * 0.5}px` })
      })

      // The number climbs as blocks first hit. An old link lists fewer codes than courses, so scale to the real total.
      const order = [...hits].sort((a, b) => a - b)
      const flip = flipper($('.count')[0], order.map((at, i) => ({ at, value: Math.round(((i + 1) / n) * stats.courses) })))
      const clock = { t: 0 }
      const draw = () => {
        const frame = frames[Math.min(frames.length - 1, Math.round(clock.t * FPS))]
        blocks.forEach((block, i) => {
          block.style.transform = `translate(${frame[i * 3] - w / 2}px, ${frame[i * 3 + 1] - h / 2}px) rotate(${frame[i * 3 + 2]}rad)`
        })
        flip(clock.t)
      }
      draw()
      tl.to(clock, { t: SETTLED + 0.3, duration: SETTLED + 0.3, ease: 'none', onUpdate: draw }, 0)
      rise(tl, $('.head'), 0.2)

      let heard = 0
      for (const at of order) {
        if (at - heard < 0.07) continue
        tl.call(sfx, ['tick'], at)
        heard = at
      }

      // The last block hits and the total lands with it.
      const full = order[n - 1]
      tl.call(sfx, ['slam'], full)
      tl.fromTo($('.count'), { scale: 1 }, { scale: 1.07, duration: 0.14, ease: 'power1.out', yoyo: true, repeat: 1, immediateRender: false }, full)
      tl.fromTo($('.word'), { opacity: 0, scale: 1.8 }, { opacity: 1, scale: 1, duration: 0.5, ease: BACK }, full)

      // Once the heap is still, the biggest subject lights up.
      if (mostly) {
        const glow = SETTLED + 0.2
        tl.to($('.face.top'), { backgroundColor: GOLD, color: MAROON, duration: 0.3, ease: OUT, stagger: 0.03 }, glow)
        tl.to($('.face:not(.top)'), { opacity: 0.45, duration: 0.4 }, glow)
        tl.call(sfx, ['pop'], glow)
        rise(tl, $('.mostly'), glow + 0.3)
      }
    },
  }
}
