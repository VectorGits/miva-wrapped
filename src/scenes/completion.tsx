import dotGrid from '../assets/dot-grid.svg'
import wave from '../assets/wave.svg'
import { gsap } from 'gsap'
import { BACK, H, T, fillTiles, fit, pop, rise, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'

const GRAPE = '#3A0F63'
const SUN = '#F5D21F'
const TANGERINE = '#F26B2C'
const BUBBLE = '#DC5A1E'
const CREAM = '#FFF5E1'
/** Where 100% is. The liquid rises from the foot of the card towards it. */
const LINE = 150
/** The pour: when it starts and how long the liquid takes to reach its level. */
const POUR = 0.95
/** The stream drops from the top of the card before the liquid starts to rise. */
const FALL_AT = 0.15
const FALL = 0.75
const FILLING = 2.8
/** How far down the card the liquid's surface is at a percentage. */
const level = (pct: number) => H - (pct / 100) * (H - LINE)

/** Bubbles from Figma: x, distance below the top of the wave image, radius. */
const BUBBLES = [
  [8.4, 180.2, 7.5], [211, 77, 5], [353, 228, 3], [359.9, 130, 5], [22.6, 140, 3], [249.9, 151.8, 10], [82.2, 234.4, 6.5], [113.8, 232.1, 11.5],
  [384.4, 189.2, 10.5], [377, 232, 11.5], [215, 99.9, 5], [86.4, 206.8, 5.5], [227.5, 164.8, 6.5], [228.1, 219.8, 11], [227.3, 115.8, 9.5],
  [318.4, 105.2, 10.5], [144.6, 178.8, 7], [128.9, 112.6, 3], [300, 205, 4],
]

export function completion(stats: WrappedStats): Omit<Scene, 'slot'> {
  const pct = stats.completion ?? 0
  const surface = level(pct)
  // The wave's average line sits 19.7 below the top of its image.
  const waveTop = surface - 19.7
  const below = H - waveTop
  // With a low level the words sit in the empty space above; with a high one they go under the surface.
  const dry = surface >= 515
  const quip = pct < 45
    ? stats.cgpa >= 2.4 ? 'And you still passed? Efficient.' : 'The videos miss you.'
    : pct < 80 ? 'More than half. Respect.' : 'You actually did the work.'
  const depth = (H - waveTop) / 256
  // The bars drop off the screen as bubbles and come back up with the wave.
  const tiles = fillTiles([], (i) => {
    const [x, y, r] = BUBBLES[i]
    return { x: x - r, y: waveTop + y * depth - r + below, w: r * 2, h: r * 2, r, c: BUBBLE }
  })

  return {
    id: 'completion', dur: 9, rest: 5.6, bg: GRAPE, fg: SUN, label: `You finished ${pct} percent of your course activities. ${quip}`, tiles,
    Back: () => (
      <>
        <img className="texture" src={dotGrid} alt="" style={{ left: 11, top: 38 }} />
        <svg className="a full" width="390" height="844" style={{ left: 0, top: 0 }}>
          <path d={`M0 ${LINE}H390`} stroke={SUN} strokeWidth={3} strokeDasharray="10 9" opacity={0.7} />
        </svg>
        {/* The stream that fills the card, thinning away once the level is reached. */}
        <div className="a stream" style={{ left: 28, top: -20, width: 24, height: H + 40, borderRadius: 12, background: TANGERINE, transformOrigin: '50% 0', opacity: 0 }} />
        <div className="a sea" style={{ left: 0, top: waveTop, width: 780, height: H + 40 }}>
          {/* A second copy one swell to the left, for screens wider than the design. */}
          <img className="slosh" src={wave} alt="" style={{ left: -260, top: 0 }} />
          <img className="slosh" src={wave} alt="" style={{ left: 0, top: 0 }} />
          <div className="a" style={{ left: -260, top: 290, width: 1040, height: H, background: TANGERINE }} />
        </div>
      </>
    ),
    Front: () => (
      <>
        <T f="bagel" s={fit('Bagel Fat One', 'ACTIVITIES YOU FINISHED', 34, 352)} y={66} c={CREAM} k="head">ACTIVITIES YOU FINISHED</T>
        <T f="anton" s={20} y={LINE - 34} x={250} c={SUN} k="full" style={{ width: 120, textAlign: 'right' }}>100%</T>
        <T f="anton" s={dry ? 150 : 124} y={dry ? surface - 190 : surface + 22} c={dry ? SUN : GRAPE} lh={1.15} k="value">0%</T>
        <T
          f="bagel" s={dry ? 46 : 32} y={dry ? Math.max(196, surface - 390) : surface + 176} x={25} c={dry ? CREAM : GRAPE} lh={1.15} k="quip"
          style={{ width: 340, textAlign: 'center', whiteSpace: 'normal' }}
        >
          {quip}
        </T>
        <T f="familjen" s={16} y={798} c={surface < 790 ? GRAPE : CREAM} w={700} k="foot">
          Based on courses with activity data
        </T>
      </>
    ),
    build({ $, tiles: bubbles, tl }) {
      const sea = $('.sea')[0]
      const value = $('.value')[0]
      const stream = $('.stream')[0]
      const fill = gsap.parseEase('power1.inOut')
      const drop = gsap.parseEase('power2.in')
      const clock = { t: 0 }
      const draw = () => {
        const p = fill(gsap.utils.clamp(0, 1, (clock.t - POUR) / FILLING))
        const down = level(pct * p) - surface
        // The surface heaves while it is being poured into, and then lies nearly still.
        const calm = gsap.utils.clamp(0, 1, (clock.t - POUR - FILLING) / 1.2)
        const heave = Math.sin(clock.t * 5) * (9 - 7 * calm)
        sea.style.transform = `translateY(${down + heave}px)`
        value.style.translate = `0 ${down + heave}px`
        value.textContent = `${Math.round(pct * p)}%`
        const fall = drop(gsap.utils.clamp(0, 1, (clock.t - FALL_AT) / FALL))
        stream.style.opacity = clock.t > FALL_AT && calm < 0.3 && pct > 0 ? '1' : '0'
        stream.style.transform = `scaleX(${1 - gsap.utils.clamp(0, 1, (clock.t - POUR - FILLING + 0.3) / 0.6)}) scaleY(${fall})`
      }
      draw()
      tl.to(clock, { t: 9, duration: 9, ease: 'none', onUpdate: draw }, 0)

      rise(tl, $('.head'), 0.1)
      tl.fromTo([...$('.full'), ...$('.value')], { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.4)
      tl.fromTo($('.slosh'), { x: 0 }, { x: -260, duration: 8, ease: 'none', repeat: -1 }, 0)
      ticks(tl, POUR, FILLING, fill, Math.min(pct, 28))
      tl.call(sfx, ['slam'], POUR + FILLING)
      tl.fromTo($('.value'), { scale: 1.12 }, { scale: 1, duration: 0.4, ease: BACK, immediateRender: false }, POUR + FILLING)
      // Start once the last bubble has landed, so the two movements never fight.
      bubbles.forEach((el, i) => {
        const y = waveTop + BUBBLES[i][1] * depth - BUBBLES[i][2]
        tl.fromTo(el, { y: y + below }, { y, duration: 2.4, ease: 'power1.inOut', immediateRender: false }, 1.2)
        tl.to(el, { y: y - 16, duration: 1.8 + (i % 4) * 0.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 3.7)
      })
      pop(tl, $('.quip'), 4.2, 1.4)
      tl.call(sfx, ['pop'], 4.25)
      tl.fromTo($('.foot'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 4.6)
    },
  }
}
