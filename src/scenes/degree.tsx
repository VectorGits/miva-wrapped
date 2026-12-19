import stripes from '../assets/stripes.svg'
import { T, Texture, dot, fillTiles, pop, rise, ticks, type Scene } from '../kit'
import { sfx } from '../sound'
import type { WrappedStats } from '../stats'

const TERRACOTTA = '#A8401C'
const CREAM = '#FFF5E1'
const PEACH = '#FFC9A3'

/** One square per unit. Past 160 units the squares shrink so the grid keeps its height. */
export function degree({ done, required }: NonNullable<WrappedStats['units']>): Omit<Scene, 'slot'> {
  // Rounded as in Figma, but never up to 100 while units are left.
  const pct = done < required ? Math.min(99, Math.round((100 * done) / required)) : 100
  const left = required - done
  const cols = Math.max(16, Math.ceil(required / 10))
  const pitch = 345.6 / cols
  const size = pitch - 3.6
  const height = Math.ceil(required / cols) * pitch
  const togo = left === 0 ? 'Every unit, done.' : `${left} ${left === 1 ? 'unit' : 'units'} to go.`
  const square = (i: number) => ({ x: 24 + (i % cols) * pitch, y: Math.floor(i / cols) * pitch, width: size, height: size, rx: 4 })

  return {
    id: 'degree', dur: 8, rest: 4.6, bg: TERRACOTTA, fg: CREAM,
    label: `Roughly ${pct} percent of your degree: ${done} of ${required} units. This is an estimate.`,
    tiles: fillTiles([], (i) => dot(20 + i * 19, 520, CREAM)),
    Back: () => <Texture src={stripes} />,
    Front: () => (
      <>
        <T f="sans" s={20} y={52} c={CREAM} w={700} k="head">HOW FAR YOU’VE COME</T>
        <T f="anton" s={pct === 100 ? 160 : 180} y={88} c={CREAM} k="pct">{pct}%</T>
        <T f="sans" s={20} y={354} c={PEACH} w={700} k="of">of your degree, roughly</T>
        <svg className="a" width="390" height={height} style={{ left: 0, top: 416 }} fill={CREAM}>
          <g className="empty" opacity={0.28}>
            {Array.from({ length: required }, (_, i) => <rect key={i} {...square(i)} />)}
          </g>
          {/* Earned units light up on top of the empty ones. */}
          {Array.from({ length: done }, (_, i) => <rect key={i} className="earned" {...square(i)} />)}
        </svg>
        <T f="bagel" s={34} y={662} c={CREAM} k="units">{done} of {required} units</T>
        <T f="sans" s={20} y={720} c={PEACH} w={700} k="togo">{togo}</T>
        <T f="sans" s={13} y={790} c={PEACH} w={700} k="note">Estimate, not an official audit</T>
      </>
    ),
    build({ $, tl }) {
      rise(tl, $('.head'), 0.1)
      pop(tl, $('.pct'), 0.4, 1.7)
      tl.call(sfx, ['slam'], 0.55)
      rise(tl, $('.of'), 1)
      tl.fromTo($('.empty'), { opacity: 0 }, { opacity: 0.28, duration: 0.4 }, 1.1)
      tl.fromTo($('.earned'), { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none', stagger: { amount: 1.8 } }, 1.4)
      ticks(tl, 1.4, 1.8, (p) => p, 30)
      rise(tl, $('.units'), 3.2)
      tl.call(sfx, ['happy'], 3.2)
      rise(tl, $('.togo'), 3.6)
      tl.fromTo($('.note'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 4)
    },
  }
}
