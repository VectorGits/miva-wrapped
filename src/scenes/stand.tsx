import crosshairs from '../assets/crosshairs.svg'
import doSvg from '../assets/do.svg'
import halftone from '../assets/halftone.svg'
import a from '../assets/stand-a.svg'
import d from '../assets/stand-d.svg'
import n from '../assets/stand-n.svg'
import q from '../assets/stand-q.svg'
import s from '../assets/stand-s.svg'
import t from '../assets/stand-t.svg'
import where from '../assets/where.svg'
import you from '../assets/you.svg'
import { BACK, OUT, T, TILE_COUNT, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'

const TOMATO = '#FF350F'
const CREAM = '#FFF5E1'
const LETTERS: [string, number][] = [[s, 51.3], [t, 45.9], [a, 58.05], [n, 66.375], [d, 51.3], [q, 51.3]]
const GAP = (366 - LETTERS.reduce((sum, [, w]) => sum + w, 0)) / 5

// The floor is laid from 19 pieces that fly in, then breaks apart again for the next card.
const piece = 366 / TILE_COUNT
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => ({ x: 12 + i * piece, y: 624, w: piece + (i < TILE_COUNT - 1 ? 0.6 : 0), h: 8, c: CREAM }))

export const stand: Omit<Scene, 'slot'> = {
  id: 'stand', dur: 6, rest: 3.7, bg: TOMATO, fg: CREAM, label: 'Where do you stand? Your grades have the answer. Tap to find out.', tiles,
  Back: () => (
    <>
      <img src={halftone} alt="" style={{ left: -3.6, top: 595.5 }} />
      <img src={crosshairs} alt="" style={{ left: 18, top: 44 }} />
    </>
  ),
  Front: () => (
    <>
      <img className="where" src={where} alt="" style={{ left: 4.16, top: 122.86 }} />
      <img className="do" src={doSvg} alt="" style={{ left: 24.64, top: 205.7 }} />
      <img className="you" src={you} alt="" style={{ left: 193.28, top: 205.7 }} />
      {/* Letters rise from behind the floor. */}
      <div className="clip" style={{ left: 0, top: 240, width: 390, height: 384 }}>
        {LETTERS.map(([src, w], i) => (
          <img key={i} className="letter" src={src} alt="" style={{ top: 44, left: 12 + LETTERS.slice(0, i).reduce((sum, [, x]) => sum + x + GAP, 0), width: w }} />
        ))}
      </div>
      <T f="sans" s={20} y={700} c={CREAM} w={700} lh={1} k="trim cap">Your grades have the answer.</T>
      <div className="pill go" style={{ left: 94, top: 744, padding: '16px 28px', background: CREAM, color: TOMATO }}>{'Tap to find out  →'}</div>
    </>
  ),
  build({ $, tl }) {
    tl.fromTo($('.where'), { x: -400 }, { x: 0, duration: 0.6, ease: BACK }, 0.2)
    tl.fromTo($('.do'), { x: -240 }, { x: 0, duration: 0.55, ease: BACK }, 0.6)
    tl.fromTo($('.you'), { x: 240 }, { x: 0, duration: 0.55, ease: BACK }, 0.6)
    const letters = $('.letter')
    tl.fromTo(letters, { y: 345 }, { y: 0, duration: 0.55, ease: BACK, stagger: 0.13 }, 1.35)
    letters.forEach((_, i) => tl.call(sfx, ['pop'], 1.45 + i * 0.13))
    tl.to(letters[5], { keyframes: { rotation: [0, -7, 5, -2, 0] }, duration: 0.8, transformOrigin: '50% 100%' }, 2.7)
    tl.fromTo($('.cap'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, 3)
    tl.fromTo($('.go'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: OUT }, 3.3)
    tl.to($('.go'), { keyframes: { scale: [1, 1.08, 1] }, duration: 0.8, repeat: 1 }, 4)
  },
}
