import sunburst from '../assets/sunburst.svg'
import { BACK, Band, IO, OUT, ROLL, T, fillTiles, fit, marquee, ticks, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { degreeClass, type WrappedStats } from '../stats'

const WINE = '#7F011F'
const SAND = '#F5EBD0'
const CELL = 230
const REEL_X = [18, 160, 266]
const QUIPS = ['warming up...', 'keep going...', 'oh, not bad...', 'wait for it...']
const ROLLS = [[0.6, 1.4], [2, 2.8], [3.4, 4.2], [5.2, 6.8]]
const LAND = 6.8
const RINGS = [135, 190, 245, 300]

/** Resting place of each confetti piece: centre x, centre y, width, height, degrees. */
const CONFETTI = [
  [32.5, 108.6, 10, 22, 20], [360.5, 108, 12, 12, 45], [18, 194, 8, 8, 0], [369.5, 227.4, 8, 24, 30], [39.6, 374.6, 14, 14, -30],
  [366.4, 366.1, 10, 22, -35], [55.8, 439.9, 8, 20, 45], [337.3, 444.2, 12, 12, -15], [30.9, 521.7, 10, 24, -60], [370.2, 549, 14, 14, 20],
  [48.5, 660.7, 12, 12, -40], [339.3, 677.6, 8, 22, 55], [203.1, 716, 10, 10, 45], [49.7, 112, 8, 8, 45], [336.7, 110.3, 10, 18, 25],
  [33.9, 693.4, 8, 20, -25], [359.7, 707.6, 12, 12, -20], [14.2, 301, 10, 20, 15],
]

/** Reel positions for every stop. Later digits always spin at least once per roll. */
export function reelStops(cgpa: number): number[][] {
  const stops = [0, 0.309, 0.536, 0.765, 1].map((f) => Math.floor(cgpa * f * 100 + 1e-6))
  const reels = [[0], [0], [0]]
  stops.slice(1).forEach((value) => {
    const digits = [Math.floor(value / 100), Math.floor(value / 10) % 10, value % 10]
    digits.forEach((digit, r) => {
      const from = reels[r][reels[r].length - 1]
      let to = from + (r ? 4 : 0)
      while (to % 10 !== digit) to++
      reels[r].push(to)
    })
  })
  return reels
}

export function cgpa(stats: WrappedStats): Omit<Scene, 'slot'> {
  const cls = degreeClass(stats.cgpa)
  const reels = reelStops(stats.cgpa)
  const band = `${cls.label}  •  ${cls.band}  •  `.repeat(4)

  // Pieces of the floor gather behind the number; the last one becomes the decimal point.
  const tiles: Tile[] = fillTiles([], (i) => ({ x: 195 - CONFETTI[i % 18][2] / 2, y: 239 - CONFETTI[i % 18][3] / 2, w: CONFETTI[i % 18][2], h: CONFETTI[i % 18][3], c: SAND, o: 0 }))
  tiles[18] = { x: 130, y: 296, w: 24, h: 34, c: SAND }

  return {
    id: 'cgpa', dur: 11, rest: 9.2, bg: WINE, fg: SAND,
    label: `Your CGPA is ${stats.cgpa.toFixed(2)}. That's ${cls.label.toLowerCase()}. ${cls.sub}`, tiles,
    Back: () => (
      <>
        <img src={sunburst} alt="" style={{ left: -705, top: -638 }} />
        {RINGS.map((r) => (
          <div key={r} className="a ring" style={{ left: 195 - r, top: 239 - r, width: r * 2, height: r * 2, borderRadius: '50%', border: `2px solid ${SAND}`, opacity: 0 }} />
        ))}
      </>
    ),
    Front: () => (
      <>
        <T f="shrik" s={44} y={48} x={21} c={SAND} k="head" style={{ fontStyle: 'italic' }}>YOUR CGPA IS...</T>
        {reels.map((stops, r) => (
          <div key={r} className="clip num" style={{ left: REEL_X[r], top: 124, width: 106, height: CELL }}>
            <div className="strip reel" style={{ fontSize: 210, lineHeight: `${CELL}px`, color: SAND }}>
              {Array.from({ length: stops[4] + 1 }, (_, v) => <div key={v}>{v % 10}</div>)}
            </div>
          </div>
        ))}
        {QUIPS.map((quip) => <T key={quip} f="sans" s={24} y={368} c={SAND} w={700} k="quip" style={{ opacity: 0 }}>{quip}</T>)}
        <T f="anton" s={46} y={372} c={SAND} k="thats">{"THAT'S"}</T>
        <div className="a" style={{ left: 0, width: 390, top: 432.7, height: 120, display: 'grid', placeItems: 'center' }}>
          <div className="cls" style={{ background: SAND, color: WINE, padding: '2px 22px 6px', fontFamily: 'Anton', whiteSpace: 'pre', fontSize: fit('Anton', cls.label, 69, 314) }}>
            {cls.label}
          </div>
        </div>
        <T f="anton" s={54} y={578} c={SAND} k="shout">{cls.shout}</T>
        <T f="sans" s={18} y={662} c={SAND} w={700} k="sub">{cls.sub}</T>
        <Band k="tape" text={band} bg={SAND} c={WINE} style={{ left: -67.6, top: 760 }} />
      </>
    ),
    build({ $, tiles: pieces, tl }) {
      tl.fromTo($('.head'), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 0.2)
      const nums = [...$('.num'), pieces[18]]
      tl.fromTo($('.num'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.25)

      ROLLS.forEach(([from, to], k) => {
        const ease = k === 3 ? ROLL : IO
        $('.reel').forEach((el, r) => tl.fromTo(el, { y: -CELL * reels[r][k] }, { y: -CELL * reels[r][k + 1], duration: to - from, ease, immediateRender: k === 0 }, from))
        ticks(tl, from, to - from, ease, reels[2][k + 1] - reels[2][k])
      })
      // One line of encouragement while the number holds.
      const holds = [[0.15, 0.6], [1.4, 2], [2.8, 3.4], [4.2, 5.2]]
      $('.quip').forEach((el, i) => {
        tl.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2, ease: OUT }, holds[i][0])
        tl.to(el, { opacity: 0, duration: 0.15 }, holds[i][1] + 0.25)
      })
      tl.to(nums, { keyframes: { x: ['+=0', '+=5', '-=10', '+=10', '-=10', '+=10', '-=10', '+=5'] }, duration: 0.5, ease: 'none' }, 4.6)

      // The landing.
      tl.call(sfx, ['slam'], LAND)
      tl.fromTo($('.num'), { scale: 1.1 }, { scale: 1, duration: 0.4, ease: BACK, immediateRender: false }, LAND)
      $('.ring').forEach((el, i) => {
        tl.fromTo(el, { opacity: 0.55, scale: 0.4 }, { opacity: 0, scale: 1.25, duration: 1.3, ease: 'power2.out', immediateRender: false }, LAND + i * 0.08)
      })
      if (cls.party) {
        pieces.slice(0, 18).forEach((el, i) => {
          const [cx, cy, w, h, rot] = CONFETTI[i]
          tl.set(el, { opacity: 1 }, LAND)
          tl.to(el, { x: cx - w / 2, y: cy - h / 2, rotation: 360 + rot, duration: 0.7, ease: OUT }, LAND)
          tl.to(el, { y: '+=10', rotation: '+=14', duration: 1.6 + (i % 5) * 0.2, ease: 'sine.inOut', yoyo: true, repeat: -1 }, LAND + 0.75)
        })
      }
      tl.set($('.tape'), { rotation: 4 }, 0)
      tl.fromTo($('.thats'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: OUT }, 7)
      tl.fromTo($('.tape'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 7.2)
      marquee(tl, $('.tape-track')[0], 65, -1)
      tl.fromTo($('.cls'), { opacity: 0, scale: 2.2, rotation: -3 }, { opacity: 1, scale: 1, duration: 0.45, ease: BACK }, 7.3)
      tl.call(sfx, ['slam'], 7.45)
      tl.fromTo($('.shout'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.4, ease: BACK }, 7.8)
      tl.call(sfx, [cls.party ? 'happy' : 'pop'], 7.85)
      tl.to($('.shout'), { keyframes: { rotation: [0, -4, 4, -2, 0] }, duration: 0.8 }, 8.2)
      tl.fromTo($('.sub'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, 8.5)
    },
  }
}
