import { useEffect, useMemo, useState } from 'react'

/** Said while the records come in. The first is always the opener; the rest are shuffled for each sign-in. */
const OPENER = 'Cogitating…'
const LINES = [
  'Cooking your Wrapped…',
  'Shocked at your brilliance…',
  'Sharpening the pencils…',
  'Counting your A’s. Slowly.',
  'Asking the course site nicely…',
  'Dusting off that one rough semester…',
  'Judging your highlighter usage…',
  'Warming up the confetti…',
  'Hunting for the course that fought back…',
  'Teaching the numbers to dance…',
  'Convincing the server to hurry…',
  'Almost there. Probably.',
]

/** One look per card style the story has. Colours are the cards' own. */
const SCENES = [
  { id: 'tiles', bg: '#0F6F6A', fg: '#F3FFE9' },
  { id: 'gears', bg: '#3A0F63', fg: '#F5D21F' },
  { id: 'paper', bg: '#1F1147', fg: '#C9B8FF' },
  { id: 'bars', bg: '#0A2614', fg: '#D4F53C' },
] as const

const SCENE_MS = 3600
const TYPE_MS = 38
const CODES = ['SEN 201', 'MTH 102', 'GST 111', 'COS 311', 'CSC 401', 'PHY 101', 'ENT 211', 'INS 204', 'IFT 212']

/** A gear with `teeth` teeth whose first tooth points along `phase` degrees, as an SVG path with a hole in the middle. */
function gearPath(cx: number, cy: number, teeth: number, pitch: number, phase: number) {
  const outer = pitch + 8
  const root = pitch - 8
  const step = (2 * Math.PI) / teeth
  const start = (phase * Math.PI) / 180 - 0.3 * step
  const at = (r: number, a: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const a = start + i * step
    d += `${i ? 'L' : 'M'}${at(root, a)}L${at(outer, a + 0.14 * step)}L${at(outer, a + 0.46 * step)}L${at(root, a + 0.6 * step)}`
  }
  const hole = pitch * 0.3
  return `${d}ZM${cx + hole} ${cy}a${hole} ${hole} 0 1 0 ${-2 * hole} 0a${hole} ${hole} 0 1 0 ${2 * hole} 0Z`
}

/**
 * Three gears that mesh: where two touch, one has a tooth on the line between the centres and the other a gap.
 * Teeth sit 10 apart on the pitch circle, so a gear's pitch radius is 5 per tooth.
 */
const GEARS = (() => {
  // The big gear has a tooth pointing at -50 degrees, and its teeth are 30 apart, so 40 degrees is a tooth too.
  const big = { cx: 100, cy: 170, teeth: 12, color: '#F5D21F', turns: 10, phase: -50 }
  const meshed = (angle: number, teeth: number, color: string) => {
    const dist = (big.teeth + teeth) * 5
    const a = (angle * Math.PI) / 180
    return { cx: big.cx + dist * Math.cos(a), cy: big.cy + dist * Math.sin(a), teeth, color, turns: (big.turns * teeth) / big.teeth, angle }
  }
  return [
    big,
    ...[meshed(-50, 7, '#F26B2C'), meshed(40, 9, '#FFF5E1')].map((g) => ({ ...g, phase: g.angle + 180 - 180 / g.teeth })),
  ].map((g, i) => ({ ...g, spin: i ? 'ccw' : 'cw', d: gearPath(g.cx, g.cy, g.teeth, g.teeth * 5, g.phase) }))
})()

const shuffle = <T,>(list: T[]) => {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Full-screen waiting card: quirky lines written out one letter at a time over looping card-like scenery. */
export function Loader({ step }: { step: string }) {
  const lines = useMemo(() => [OPENER, ...shuffle(LINES)], [])
  const [n, setN] = useState(0)
  const [shown, setShown] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const line = lines[n % lines.length]
  const scene = SCENES[n % SCENES.length]

  useEffect(() => {
    const next = setInterval(() => setN((i) => i + 1), SCENE_MS)
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => { clearInterval(next); clearInterval(clock) }
  }, [])

  useEffect(() => {
    if (reduced) return setShown(line.length)
    setShown(0)
    const type = setInterval(() => setShown((c) => Math.min(line.length, c + 1)), TYPE_MS)
    return () => clearInterval(type)
  }, [line, reduced])

  return (
    <div className="loader" style={{ background: scene.bg, color: scene.fg }} role="status" aria-live="polite">
      <div className="art" key={n} aria-hidden>
        {scene.id === 'tiles' && CODES.map((code, i) => (
          <span key={code} className="tile" style={{ left: `${6 + ((i * 37) % 76)}%`, animationDelay: `${(i % 5) * 0.28}s`, rotate: `${((i * 53) % 40) - 20}deg` }}>{code}</span>
        ))}
        {scene.id === 'gears' && (
          <svg className="gears" viewBox="0 0 300 300">
            {GEARS.map((g, i) => (
              <path key={i} d={g.d} fill={g.color} fillRule="evenodd" className={g.spin} style={{ transformOrigin: `${g.cx}px ${g.cy}px`, animationDuration: `${g.turns}s` }} />
            ))}
          </svg>
        )}
        {scene.id === 'paper' && (
          <div className="sheet">
            <svg viewBox="0 0 200 140" fill="none" stroke="#D7261E" strokeWidth="6" strokeLinecap="round">
              <path pathLength={1} d="M52 56C30 40 28 88 56 96C86 104 100 52 70 36C58 30 44 36 38 44" />
              <path pathLength={1} d="M30 122C80 112 130 120 176 108" />
            </svg>
          </div>
        )}
        {scene.id === 'bars' && (
          <div className="bars">{[0.5, 0.8, 0.62, 1, 0.74].map((h, i) => <i key={i} style={{ ['--h' as string]: h, animationDelay: `${i * 0.18}s` }} className={i === 3 ? 'top' : ''} />)}</div>
        )}
      </div>
      <p className="line" aria-hidden>{line.slice(0, shown)}<b className="caret" /></p>
      <p className="sr">{line}</p>
      <p className="step">{seconds > 18 ? `${step} Still going. The course site is slow today.` : step}</p>
    </div>
  )
}
