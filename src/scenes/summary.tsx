import type { PointerEvent, ReactNode } from 'react'
import phrase from '../assets/phrase.svg'
import { BACK, OUT, T, dot, fillTiles, fit, type Scene } from '../kit'
import { sfx } from '../sound'
import { PERSONAS, bestSemester, degreeClass, ordinal, type WrappedStats } from '../stats'
import { GRADE_COLOURS } from './grades'
import { EMBLEMS } from './persona'

const BG = '#4D1418'
const PINK = '#F6B2C1'
const CREAM = '#FFF5E1'
const INK = '#2A1710'
const WINE = '#7F011F'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** A tile of the card. It carries its own background so the whole of it can be dealt onto the card. */
const In = ({ box, bg, c, children }: { box: Box; bg: string; c: string; children: ReactNode }) => (
  <div className="a info" style={{ left: box.x, top: box.y, width: box.w, height: box.h, background: bg, color: c, borderRadius: 14, overflow: 'hidden' }}>{children}</div>
)

/** A number that counts up from zero as its tile arrives. It reads correctly even if nothing animates it. */
const Count = ({ to, places = 0, suffix = '' }: { to: number; places?: number; suffix?: string }) => (
  <span className="n" data-to={to} data-places={places} data-suffix={suffix}>{to.toFixed(places)}{suffix}</span>
)

/** Everything on one card, in the colours each number had on its own card. Not in Figma yet. */
export function summary(stats: WrappedStats): Omit<Scene, 'slot'> {
  const me = PERSONAS.find((p) => p.id === stats.persona)!
  const graded = stats.cgpa > 0
  const cls = degreeClass(stats.cgpa)
  const grades = stats.grades ?? []
  const graduated = grades.reduce((sum, g) => sum + g.count, 0)
  const hasBest = stats.semesters.length > 1
  const hasDone = stats.completion !== null
  const full = { x: 16, w: 358 }
  const left = { x: 16, w: 173 }
  const right = { x: 201, w: 173 }

  const courses: Box = { ...(graded ? left : full), y: 118, h: 140 }
  const cgpa: Box | null = graded ? { ...right, y: 118, h: 140 } : null
  const letters: Box | null = graduated ? { ...full, y: 270, h: 66 } : null
  const mid = letters ? 348 : 270
  const best: Box | null = hasBest ? { ...(hasDone ? left : full), y: mid, h: 170 } : null
  const done: Box | null = hasDone ? { ...(hasBest ? right : full), y: mid, h: 170 } : null
  const who: Box = { ...full, y: best || done ? mid + 182 : mid, h: 122 }

  const bestIndex = hasBest ? bestSemester(stats.semesters) : 0
  const top = stats.semesters[bestIndex]
  const tied = stats.semesters.filter((s) => s.gpa === top?.gpa).length
  const next = PERSONAS.find((p) => p.id === stats.runnerUp)
  const barW = best ? (best.w - 32 - 4 * (stats.semesters.length - 1)) / stats.semesters.length : 0

  return {
    id: 'summary', dur: 10, rest: 3.8, bg: BG, fg: PINK,
    label: `Your Miva Wrapped: ${stats.courses} courses${graded ? `, CGPA ${stats.cgpa.toFixed(2)}, ${cls.label.toLowerCase()}` : ''}, persona ${me.name}${next ? `, runner-up ${next.name}` : ''}.`,
    tiles: fillTiles([], (i) => dot(40 + i * 17, 60, PINK)),
    Front: ({ share, copyLink, restart }) => {
      const stop = { onPointerDown: (e: PointerEvent) => e.stopPropagation() }
      const link = { color: PINK, padding: '10px 4px', fontWeight: 700, fontSize: 16, textDecoration: 'underline', textUnderlineOffset: 4, pointerEvents: 'auto' as const }
      return (
        <>
          {/* The phrase without its trailing bullet. */}
          <div className="clip logo" style={{ left: 16, top: 44, width: 358, height: 59 }}>
            <img src={phrase} alt="" style={{ left: 0, top: 0, width: 399.2, height: 58.1 }} />
          </div>
          <In box={courses} bg="#008080" c="#F5F5DC">
            <div className="t" style={{ left: 16, top: 2, font: "84px/1.2 'Anton'" }}><Count to={stats.courses} /></div>
            <T f="sans" s={16} y={104} x={16} c="inherit" w={700}>{stats.courses === 1 ? 'course' : 'courses'}</T>
          </In>
          {cgpa && (
            <In box={cgpa} bg="#F5EBD0" c={WINE}>
              <div className="t" style={{ left: 16, top: -4, font: "76px/1.2 'Anton'" }}><Count to={stats.cgpa} places={2} /></div>
              <div className="t" style={{ left: 16, top: 84, font: `${fit('Anton', `CGPA · ${cls.label}`, 16, 141)}px/1.3 'Anton'`, whiteSpace: 'pre' }}>CGPA · {cls.label}</div>
              {/* The ruler from the climb, laid on its side. */}
              <div className="a" style={{ left: 16, top: 119, width: 141, height: 6, borderRadius: 3, background: 'rgba(127,1,31,.22)' }} />
              <div className="a gauge" style={{ left: 16, top: 119, width: (141 * stats.cgpa) / 5, height: 6, borderRadius: 3, background: WINE, transformOrigin: '0 50%' }} />
              {[1.5, 2.4, 3.5, 4.5].map((line) => (
                <div key={line} className="a" style={{ left: 16 + (141 * line) / 5 - 1, top: 115, width: 2, height: 14, background: WINE, opacity: 0.55 }} />
              ))}
              <div className="a pin" style={{ left: 16 + (141 * stats.cgpa) / 5 - 7, top: 106, width: 0, height: 0, border: '7px solid transparent', borderBottom: 0, borderTop: `10px solid ${WINE}` }} />
            </In>
          )}
          {letters && (
            <In box={letters} bg={CREAM} c={INK}>
              <div className="t" style={{ left: 0, width: 358, top: 8, display: 'flex', justifyContent: 'center', gap: 16, font: `${grades.length > 4 ? 18 : 24}px/1.2 'Anton'` }}>
                {grades.map((g) => (
                  <span key={g.symbol} style={{ color: GRADE_COLOURS[g.symbol] ?? INK, whiteSpace: 'pre' }}><Count to={g.count} /> {g.symbol}{g.count === 1 ? '' : '’s'}</span>
                ))}
              </div>
              <div className="a split" style={{ left: 16, top: 44, width: 326, height: 12, display: 'flex', gap: 2, borderRadius: 6, overflow: 'hidden', transformOrigin: '0 50%' }}>
                {grades.map((g) => <div key={g.symbol} style={{ flex: g.count, background: GRADE_COLOURS[g.symbol] ?? INK }} />)}
              </div>
            </In>
          )}
          {best && (
            <In box={best} bg="#16587B" c="#F5EEDD">
              <T f="sans" s={14} y={14} x={16} c="#84B3CE" w={700}>Best semester</T>
              {stats.semesters.map((s, i) => {
                const h = Math.max(5, (s.gpa / 5) * 70)
                return <div key={i} className="a column" style={{ left: 16 + i * (barW + 4), top: 122 - h, width: barW, height: h, borderRadius: 3, background: s.gpa === top.gpa ? '#F5EEDD' : '#84B3CE', transformOrigin: '50% 100%' }} />
              })}
              <T f="sans" s={14} y={137} x={16} c="inherit" w={700}>{tied > 1 ? `${top.gpa.toFixed(2)}, ${tied} times` : `${top.level}L, ${ordinal(top.semester)} semester`}</T>
            </In>
          )}
          {done && (
            <In box={done} bg="#6A35A0" c="#F5D21F">
              <div className="t" style={{ left: 16, top: 2, font: `${fit('Anton', `${stats.completion}%`, 72, done.w - 32)}px/1.2 'Anton'` }}><Count to={stats.completion!} suffix="%" /></div>
              <T f="sans" s={14} y={84} x={16} c="inherit" w={700}>course completion</T>
              <div className="a" style={{ left: 16, top: 120, width: done.w - 32, height: 30, borderRadius: 6, boxShadow: 'inset 0 0 0 2px #F26B2C' }} />
              <div className="a gauge" style={{ left: 16, top: 120, width: Math.max(12, ((done.w - 32) * stats.completion!) / 100), height: 30, borderRadius: 6, background: '#F26B2C', transformOrigin: '0 50%' }} />
            </In>
          )}
          <In box={who} bg={me.bg} c={me.fg}>
            <T f="sans" s={14} y={14} x={16} c="inherit" w={700}>{next ? `Persona · runner-up ${next.name}` : 'Academic persona'}</T>
            <T f="alegreya" s={fit('Alegreya Sans', me.name, 68, 236)} y={30} x={14} c="inherit" w={900} lh="84px">{me.name}</T>
            <div className="a emblem" style={{ left: 260, top: 20, width: 82, height: 82, borderRadius: '50%', background: me.fg, color: me.bg, display: 'grid', placeItems: 'center' }}>
              <svg viewBox="0 0 100 100" width="54" height="54" fill="currentColor" style={{ position: 'static' }}>{EMBLEMS[me.id]}</svg>
            </div>
          </In>
          {/* Takes the place of the buttons on the shared image. */}
          <div className="t shot-only" style={{ left: 0, top: 690, width: 390, textAlign: 'center', font: "54px/1 'Anton'", color: PINK }}>{"WHAT'S YOURS?"}</div>
          <div data-nocapture="">
            <button {...stop} className="pill act" style={{ left: 16, top: 690, width: 358, height: 54, background: PINK, color: BG }} onClick={share}>Share my Wrapped</button>
            <button {...stop} className="a act" style={{ ...link, left: 92, top: 752 }} onClick={copyLink}>Copy link</button>
            <button {...stop} className="a act" style={{ ...link, left: 212, top: 752 }} onClick={restart}>Watch again</button>
          </div>
        </>
      )
    },
    build({ $, tl }) {
      tl.fromTo($('.logo'), { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, 0.3)
      const cards = $('.info')
      // Dealt one at a time from a deck below the card, the persona last and after a pause.
      cards.forEach((card, i) => {
        const last = i === cards.length - 1
        const at = last ? 0.7 + i * 0.26 + 0.35 : 0.7 + i * 0.26
        const x = 195 - (card.offsetLeft + card.offsetWidth / 2)
        const y = 900 - card.offsetTop
        tl.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.1 }, at)
        tl.fromTo(card, { x, y, rotation: i % 2 ? 14 : -14, scale: last ? 1.3 : 1 }, { x: 0, y: 0, rotation: 0, scale: 1, duration: last ? 0.6 : 0.45, ease: last ? BACK : OUT }, at)
        tl.call(sfx, [last ? 'slam' : 'tick'], at + (last ? 0.45 : 0.3))

        const numbers = [...card.querySelectorAll<HTMLElement>('.n')]
        if (numbers.length) {
          const count = { p: 0 }
          const draw = () => numbers.forEach((n) => {
            const places = Number(n.dataset.places)
            const scale = 10 ** places
            n.textContent = (Math.floor(Number(n.dataset.to) * count.p * scale + 1e-6) / scale).toFixed(places) + n.dataset.suffix
          })
          draw()
          tl.to(count, { p: 1, duration: 0.8, ease: 'power2.out', onUpdate: draw }, at + 0.2)
        }
        const grow = (selector: string, axis: 'scaleX' | 'scaleY') => {
          const bars = card.querySelectorAll(selector)
          if (bars.length) tl.fromTo(bars, { [axis]: 0 }, { [axis]: 1, duration: 0.6, ease: OUT, stagger: 0.04 }, at + 0.35)
        }
        grow('.gauge', 'scaleX')
        grow('.split', 'scaleX')
        grow('.column', 'scaleY')
      })
      const end = 0.7 + (cards.length - 1) * 0.26 + 0.35
      tl.fromTo($('.emblem'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.5, ease: BACK }, end + 0.4)
      const pin = $('.pin')
      if (pin.length) tl.fromTo(pin, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.35, ease: BACK }, 1.9)
      tl.fromTo($('.act'), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4, ease: BACK, stagger: 0.08 }, end + 0.7)
      tl.call(sfx, ['happy'], end + 0.7)
    },
  }
}
