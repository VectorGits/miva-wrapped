import dotGrid from '../assets/dot-grid.svg'
import wave from '../assets/wave.svg'
import { CustomEase } from 'gsap/CustomEase'
import { BACK, H, OUT, T, fillTiles, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'

const GRAPE = '#3A0F63'
const SUN = '#F5D21F'
const TANGERINE = '#F26B2C'
const BUBBLE = '#DC5A1E'
const CELL = 250
const FILL = CustomEase.create('fill', '.3,.7,.2,1')

/** Bubbles from Figma: x, distance below the top of the wave image, radius. */
const BUBBLES = [
  [8.4, 180.2, 7.5], [211, 77, 5], [353, 228, 3], [359.9, 130, 5], [22.6, 140, 3], [249.9, 151.8, 10], [82.2, 234.4, 6.5], [113.8, 232.1, 11.5],
  [384.4, 189.2, 10.5], [377, 232, 11.5], [215, 99.9, 5], [86.4, 206.8, 5.5], [227.5, 164.8, 6.5], [228.1, 219.8, 11], [227.3, 115.8, 9.5],
  [318.4, 105.2, 10.5], [144.6, 178.8, 7], [128.9, 112.6, 3], [300, 205, 4],
]

export function completion(stats: WrappedStats): Omit<Scene, 'slot'> {
  const pct = stats.completion ?? 0
  // The wave's average line sits at the same percentage of the screen height.
  const waveTop = H * (1 - pct / 100) - 19.7
  const rise = H - waveTop
  const quip = pct < 45
    ? stats.cgpa >= 2.4 ? 'And you still passed? Efficient.' : 'The videos miss you.'
    : pct < 80 ? 'More than half. Respect.' : 'You actually did the work.'
  const depth = (H - waveTop) / 256
  // The bars drop off the screen as bubbles and come back up with the wave.
  const tiles = fillTiles([], (i) => {
    const [x, y, r] = BUBBLES[i]
    return { x: x - r, y: waveTop + y * depth - r + rise, w: r * 2, h: r * 2, r, c: BUBBLE }
  })

  // Drawn twice: in yellow above the water, and in grape inside it, so it stays readable at any percentage.
  const Words = ({ wet }: { wet?: boolean }) => {
    const c = wet ? GRAPE : SUN
    return (
      <>
        <T f="bagel" s={48} y={46} c={c} k="head">YOUR AVERAGE</T>
        <div className="clip counter" style={{ left: 0, top: 122, width: 390, height: CELL }}>
          <div className="strip reel" style={{ fontSize: 171, lineHeight: `${CELL}px`, color: c }}>
            {Array.from({ length: pct + 1 }, (_, v) => <div key={v}>{v}%</div>)}
          </div>
        </div>
        <T f="bagel" s={45} y={337} c={c} k="cc">{'COURSE\nCOMPLETION'}</T>
        <T f="bagel" s={45} y={465} c={c} k="rate">RATE</T>
        <T f="sans" s={20} y={547} c={wet ? GRAPE : TANGERINE} w={700} k="quip">{quip}</T>
        <T f="familjen" s={15} y={798} c={wet ? GRAPE : TANGERINE} w={700} k="foot">
          Based on {stats.completionCourses} {stats.completionCourses === 1 ? 'course' : 'courses'} with activity data
        </T>
      </>
    )
  }

  return {
    id: 'completion', dur: 8, rest: 5.2, bg: GRAPE, fg: SUN, label: `Your average course completion rate is ${pct} percent. ${quip}`, tiles,
    Back: () => (
      <>
        <img src={dotGrid} alt="" style={{ left: 11, top: 38 }} />
        <div className="a sea" style={{ left: 0, top: waveTop, width: 780, height: H + 40 }}>
          <img className="slosh" src={wave} alt="" style={{ left: 0, top: 0 }} />
          <div className="a" style={{ left: 0, top: 290, width: 780, height: H, background: TANGERINE }} />
        </div>
      </>
    ),
    Front: () => (
      <>
        <Words />
        <div className="clip dive" aria-hidden style={{ left: 0, top: waveTop + 15, width: 390, height: H }}>
          <div className="a dive-in" style={{ left: 0, top: -(waveTop + 15), width: 390, height: H }}>
            <Words wet />
          </div>
        </div>
      </>
    ),
    build({ $, tiles: bubbles, tl }) {
      const roll = { duration: 2.6, ease: FILL }
      tl.fromTo($('.head'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 0.2)
      tl.fromTo($('.counter'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.25)
      tl.fromTo($('.reel'), { y: 0 }, { y: -CELL * pct, ...roll }, 0.6)
      ticks(tl, 0.6, 2.6, FILL, pct)
      tl.fromTo([...$('.sea'), ...$('.dive')], { y: rise }, { y: 0, ...roll }, 0.6)
      tl.fromTo($('.dive-in'), { y: -rise }, { y: 0, ...roll }, 0.6)
      tl.fromTo($('.slosh'), { x: 0 }, { x: -260, duration: 8, ease: 'none', repeat: -1 }, 0)
      // Start once the last bubble has landed, so the two movements never fight.
      bubbles.forEach((el, i) => {
        const y = waveTop + BUBBLES[i][1] * depth - BUBBLES[i][2]
        tl.fromTo(el, { y: y + rise }, { y, duration: 2, ease: FILL, immediateRender: false }, 1.2)
        tl.to(el, { y: y - 16, duration: 1.8 + (i % 4) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 3.3)
      })
      tl.fromTo($('.cc'), { x: -390 }, { x: 0, duration: 0.6, ease: BACK }, 1)
      tl.fromTo($('.rate'), { x: 390 }, { x: 0, duration: 0.6, ease: BACK }, 1.2)
      tl.fromTo($('.counter'), { scale: 1.12 }, { scale: 1, duration: 0.4, ease: BACK, immediateRender: false }, 3.2)
      tl.call(sfx, ['slam'], 3.2)
      tl.fromTo($('.foot'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 3.6)
      tl.fromTo($('.quip'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.4, ease: BACK }, 3.8)
      tl.call(sfx, ['pop'], 3.85)
      tl.to($('.quip'), { keyframes: { rotation: [0, -4, 4, 0] }, duration: 0.6 }, 4.4)
    },
  }
}
