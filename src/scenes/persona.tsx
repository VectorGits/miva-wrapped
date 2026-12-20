import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { BACK, H, IO, LANDED, T, TILE_COUNT, FONTS, fit, pop, ticks, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import type { ReactNode } from 'react'
import { PERSONAS, bestSemester, type PersonaId, type WrappedStats } from '../stats'

const STEP = 350
const CENTRE = 422
const SPIN = CustomEase.create('spin', '.3,.14,.18,1')
const mod = (a: number, b: number) => ((a % b) + b) % b

// Bubbles straighten out into ticks on the dial. The real dial takes over when they land.
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => {
  const row = Math.floor(i / 2) * 2 + 1
  const long = row % 5 === 0
  return { x: i % 2 ? (long ? 374 : 382) : 0, y: row * 35, w: long ? 16 : 8, h: 3, c: PERSONAS[0].fg }
})

const tick = (side: 'left' | 'right', w: number, every: number) => ({
  [side]: 0, top: -175, width: w, height: H + 175,
  background: `repeating-linear-gradient(currentColor 0 3px, transparent 3px ${every}px)`,
})

const CREAM = '#FFF8E8'
/** The darker of each persona's two colours, which reads well on the cream card. */
const INKS: Record<PersonaId, string> = {
  scholar: '#1B49C4', finisher: '#00315F', strategist: '#A81010', maverick: '#B04E17', comeback: '#22702C', explorer: '#1D6529', sprinter: '#C44400',
  rocket: '#2B1B6B', steady: '#0F6E6E', rollercoaster: '#7A1FA2', perfectionist: '#7A5C00', clutch: '#0B7A3B', specialist: '#8A3B12',
}

/** A simple bold shape for each persona, drawn on a 100 by 100 field. */
export const EMBLEMS: Record<PersonaId, ReactNode> = {
  scholar: <><path d="M50 18 96 38 50 58 4 38Z" /><path d="M24 54v18q26 20 52 0V54L50 65Z" /><path d="M86 43h6v32h-6Z" /></>,
  finisher: <><path d="M20 12h8v78h-8Z" /><path d="M28 16h18v17H28Zm36 0h18v17H64ZM46 33h18v17H46ZM28 50h18v17H28Zm36 0h18v17H64Z" /><path d="M28 16h54v51H28Z" fill="none" stroke="currentColor" strokeWidth="3" /></>,
  strategist: <><path d="M14 68 8 26l24 18 18-28 18 28 24-18-6 42Z" /><path d="M14 74h72v11H14Z" /></>,
  maverick: <path d="M58 6 20 56h23l-7 38 44-54H55Z" />,
  comeback: <g fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"><path d="M12 36 40 70 82 26" /><path d="M58 22h28v28" /></g>,
  explorer: <><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="7" /><path d="M70 30 58 58 30 70l12-28Z" /></>,
  sprinter: <g fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"><path d="m14 24 24 26-24 26M42 24l24 26-24 26M70 24l18 26-18 26" /></g>,
  rocket: <><path d="M50 6c16 12 22 30 18 56H32C28 36 34 18 50 6Z" /><path d="M32 46 16 72h17ZM68 46l16 26H67ZM40 68h20L50 94Z" /></>,
  steady: <path d="M12 26h76v12H12Zm0 18h76v12H12Zm0 18h76v12H12Z" />,
  rollercoaster: <path d="M6 70C20 20 34 20 46 50s24 34 48-28" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />,
  perfectionist: <path d="m50 6 12 29 32 3-24 21 7 31-27-17-27 17 7-31L6 38l32-3Z" />,
  clutch: <g fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round"><circle cx="50" cy="54" r="34" /><path d="M50 34v20l13 9M38 8h24" /></g>,
  specialist: <><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" strokeWidth="8" /><circle cx="50" cy="50" r="22" fill="none" stroke="currentColor" strokeWidth="8" /><circle cx="50" cy="50" r="7" /></>,
}

/** The two numbers that earned the persona. */
export function facts(stats: WrappedStats): [string, string][] {
  const gpas = stats.semesters.map((s) => s.gpa)
  const best = stats.semesters.length ? stats.semesters[bestSemester(stats.semesters)].gpa.toFixed(2) : null
  const cgpa: [string, string] | null = stats.cgpa > 0 ? [stats.cgpa.toFixed(2), 'CGPA'] : null
  const done: [string, string] | null = stats.completion === null ? null : [`${stats.completion}%`, 'of activities']
  const top: [string, string] | null = best === null ? null : [best, 'best semester']
  const courses: [string, string] = [String(stats.courses), 'courses']
  const As = stats.grades?.find((g) => g.symbol === 'A')?.count
  const changes = gpas.slice(1).map((g, i) => g - gpas[i])
  const { nineties = 0, onTheLine = 0, specialist = null } = stats.traits ?? {}
  const picks: Record<PersonaId, ([string, string] | null)[]> = {
    rocket: [top, cgpa],
    steady: [gpas.length ? [(Math.max(...gpas) - Math.min(...gpas)).toFixed(2), 'widest gap'] : null, cgpa],
    rollercoaster: changes.length ? [[`+${Math.max(0, ...changes).toFixed(2)}`, 'biggest climb'], [Math.min(0, ...changes).toFixed(2), 'biggest dip']] : [cgpa],
    perfectionist: [nineties ? [String(nineties), 'scores of 90+'] : null, cgpa],
    clutch: [onTheLine ? [String(onTheLine), 'on the line'] : null, cgpa],
    specialist: [specialist ? [String(specialist.count), `A’s in ${specialist.subject}`] : null, cgpa],
    maverick: [cgpa, done],
    scholar: [cgpa, As ? [String(As), As === 1 ? 'A grade' : 'A grades'] : top],
    finisher: [done, cgpa],
    comeback: gpas.length > 1 ? [[Math.min(...gpas.slice(0, -1)).toFixed(2), 'your low'], [gpas[gpas.length - 1].toFixed(2), 'latest']] : [cgpa],
    strategist: [cgpa, top],
    sprinter: [courses, gpas.length ? [(stats.courses / gpas.length).toFixed(1), 'a semester'] : null],
    explorer: [courses, cgpa],
  }
  return picks[stats.persona].filter((fact) => fact !== null)
}

export function persona(stats: WrappedStats): Omit<Scene, 'slot'> {
  const index = PERSONAS.findIndex((p) => p.id === stats.persona)
  const me = PERSONAS[index]
  // The reel passes at least one full round, overshoots by one name, then comes back.
  const stop = index + PERSONAS.length
  const next = PERSONAS.find((p) => p.id === stats.runnerUp)
  const names = Array.from({ length: stop + 3 }, (_, k) => PERSONAS[k % PERSONAS.length].name)

  const ink = INKS[me.id]
  const earned = facts(stats)

  return {
    id: 'persona', dur: 13, rest: 9.8, bg: PERSONAS[0].bg, fg: PERSONAS[0].fg,
    label: `Your academic persona is ${me.name}. ${next ? `Runner-up: ${next.name}. ` : ''}${me.tagline} ${earned.map((fact) => fact.join(' ')).join(', ')}.`, tiles,
    Front: () => (
      <div className="a reel" style={{ inset: 0, color: PERSONAS[0].fg }}>
        <div className="a dial" style={{ inset: 0, opacity: 0 }}>
          <div className="a" style={tick('left', 8, 35)} />
          <div className="a" style={tick('left', 16, 175)} />
          <div className="a" style={tick('right', 8, 35)} />
          <div className="a" style={tick('right', 16, 175)} />
        </div>
        {names.map((name, k) => (
          <T key={k} f="fredoka" s={fit('Fredoka', name, 88, 350)} y={CENTRE - 53} c="currentColor" w={700} lh="106px" k="name">{name}</T>
        ))}
        {/* The collectible the reel turns into. */}
        <div className="a card" style={{ left: 40, top: 150, width: 310, height: 552, borderRadius: 28, background: CREAM, border: `10px solid ${ink}`, boxSizing: 'border-box', overflow: 'hidden', color: ink, boxShadow: '0 18px 40px rgba(0,0,0,.28)', opacity: 0 }}>
          <T f="brico" s={14} y={20} c={ink} w={700} k="intro" style={{ width: 290, letterSpacing: '.12em' }}>YOUR ACADEMIC PERSONA</T>
          <div className="a emblem" style={{ left: 60, top: 56, width: 170, height: 170, borderRadius: '50%', background: ink, color: CREAM, display: 'grid', placeItems: 'center' }}>
            <svg viewBox="0 0 100 100" width="112" height="112" fill="currentColor" style={{ position: 'static' }}>{EMBLEMS[me.id]}</svg>
          </div>
          <T f="fredoka" s={fit('Fredoka', me.name, 66, 262)} y={238} c={ink} w={700} lh="80px" k="title" style={{ width: 290 }}>{me.name}</T>
          <T f="brico" s={18} y={326} c={ink} w={700} k="tag" style={{ width: 290 }}>{me.tagline}</T>
          <div className="a" style={{ left: 0, top: 376, width: 290, display: 'flex', justifyContent: 'center', gap: 12 }}>
            {earned.map(([value, caption]) => (
              <div key={caption} className="fact" style={{ width: 124, padding: '8px 0 10px', borderRadius: 16, border: `3px solid ${ink}`, textAlign: 'center' }}>
                <div style={{ font: "700 40px/1.1 'Fredoka'" }}>{value}</div>
                <div style={{ fontFamily: FONTS.brico, fontWeight: 700, fontSize: 13 }}>{caption}</div>
              </div>
            ))}
          </div>
          {next && <T f="brico" s={15} y={468} c={ink} w={700} k="next" style={{ width: 290 }}>Runner-up: {next.name}</T>}
          <div className="t" style={{ left: 0, width: 290, bottom: 14, textAlign: 'center', font: "700 17px 'Fredoka'", letterSpacing: '.18em', color: ink }}>MIVA WRAPPED</div>
          <div className="a shine" style={{ left: -140, top: -60, width: 90, height: 660, rotate: '20deg', background: 'linear-gradient(90deg, transparent, rgba(255,255,255,.85), transparent)', pointerEvents: 'none' }} />
        </div>
      </div>
    ),
    build({ $, tiles: pieces, tl, colors }) {
      const reel = $('.reel')[0]
      const dial = $('.dial')[0]
      const els = $('.name')
      const pos = { p: 0 }
      let shown = 0
      const render = () => {
        els.forEach((el, k) => {
          const away = pos.p - k
          el.style.visibility = Math.abs(away) < 2 ? 'visible' : 'hidden'
          gsap.set(el, { y: away * STEP, scale: gsap.utils.interpolate(1, 50 / 88, Math.min(1, Math.abs(away))) })
        })
        gsap.set(dial, { y: mod(pos.p * STEP, 175) })
        const near = Math.round(pos.p)
        if (near !== shown) {
          shown = near
          const p = PERSONAS[mod(near, PERSONAS.length)]
          colors(p.bg, p.fg)
          reel.style.color = p.fg
        }
      }
      render()
      tl.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.25)
      tl.to(dial, { opacity: 1, duration: 0.01 }, LANDED)
      tl.to(pieces, { opacity: 0, duration: 0.01 }, LANDED)
      // The spin waits for the tiles to land, so it starts a little later than in Figma and runs a little shorter.
      const from = LANDED + 0.05
      tl.to(pos, { p: stop + 1, duration: 5.8 - from, ease: SPIN, onUpdate: render }, from)
      ticks(tl, from, 5.8 - from, SPIN, stop + 1)
      tl.to(pos, { p: stop, duration: 0.7, ease: IO, onUpdate: render }, 6.1)
      tl.call(sfx, ['slam'], 6.7)
      // The names drop away and the card turns up in their place.
      tl.to(els, { opacity: 0, duration: 0.25 }, 7.1)
      tl.fromTo($('.card'), { opacity: 0, scaleX: 0, scaleY: 0.9 }, { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.5, ease: BACK }, 7.3)
      tl.call(sfx, ['pop'], 7.35)
      pop(tl, $('.emblem'), 7.6, 0.4)
      $('.fact').forEach((el, i) => {
        pop(tl, el, 8.2 + i * 0.5, 2)
        tl.call(sfx, ['slam'], 8.35 + i * 0.5)
      })
      tl.call(sfx, ['happy'], 9.3)
      if ($('.next').length) tl.fromTo($('.next'), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4 }, 9.3)
      tl.fromTo($('.shine'), { x: 0 }, { x: 560, duration: 1.1, ease: 'power1.inOut', repeat: -1, repeatDelay: 1.4, immediateRender: false }, 7.9)
      tl.fromTo($('.card'), { rotation: 0 }, { rotation: 2, duration: 0.9, ease: 'sine.inOut', immediateRender: false }, 8)
      tl.to($('.card'), { rotation: -2, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1 }, 8.9)
    },
  }
}
