import phrase from '../assets/phrase.svg'
import { BACK, LANDED, OUT, T, dot, fillTiles, fit, type Scene, type Tile } from '../kit'
import { sfx } from '../sound'
import { PERSONAS, bestSemester, degreeClass, ordinal, type WrappedStats } from '../stats'

const BG = '#4D1418'
const PINK = '#F6B2C1'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Everything on one card, in the colours each number had on its own card. Not in Figma yet. */
export function summary(stats: WrappedStats): Omit<Scene, 'slot'> {
  const me = PERSONAS.find((p) => p.id === stats.persona)!
  const graded = stats.cgpa > 0
  const cls = degreeClass(stats.cgpa)
  const hasBest = stats.semesters.length > 1
  const hasDone = stats.completion !== null
  const full = { x: 16, w: 358 }
  const left = { x: 16, w: 173 }
  const right = { x: 201, w: 173 }

  const courses: Box = { ...(graded ? left : full), y: 118, h: 140 }
  const cgpa: Box | null = graded ? { ...right, y: 118, h: 140 } : null
  const label: Box | null = graded ? { ...full, y: 270, h: 66 } : null
  const mid = graded ? 348 : 270
  const best: Box | null = hasBest ? { ...(hasDone ? left : full), y: mid, h: 170 } : null
  const done: Box | null = hasDone ? { ...(hasBest ? right : full), y: mid, h: 170 } : null
  const who: Box = { ...full, y: best || done ? mid + 182 : mid, h: 122 }

  const bestIndex = hasBest ? bestSemester(stats.semesters) : 0
  const top = stats.semesters[bestIndex]
  const used: Tile[] = [{ ...courses, c: '#008080', r: 14 }, { ...who, c: me.bg, r: 14 }]
  if (cgpa) used.push({ ...cgpa, c: '#F5EBD0', r: 14 })
  if (label) used.push({ ...label, c: '#FF350F', r: 14 })
  if (done) {
    used.push({ ...done, c: '#6A35A0', r: 14 })
    used.push({ x: done.x + 16, y: done.y + 120, w: Math.max(12, ((done.w - 32) * stats.completion!) / 100), h: 30, c: '#F26B2C', r: 6 })
  }
  if (best) {
    used.push({ ...best, c: '#16587B', r: 14 })
    const gap = 4
    const w = (best.w - 32 - gap * (stats.semesters.length - 1)) / stats.semesters.length
    stats.semesters.forEach((s, i) => {
      const h = Math.max(5, (s.gpa / 5) * 70)
      used.push({ x: best.x + 16 + i * (w + gap), y: best.y + 122 - h, w, h, c: i === bestIndex ? '#F5EEDD' : '#84B3CE', r: 3 })
    })
  }

  const In = ({ box, c, children }: { box: Box; c: string; children: React.ReactNode }) => (
    <div className="a info" style={{ left: box.x, top: box.y, width: box.w, height: box.h, color: c }}>{children}</div>
  )
  const small = { left: 16, width: 'auto' as const }

  return {
    id: 'summary', dur: 10, rest: 2.4, bg: BG, fg: PINK,
    label: `Your Miva Wrapped: ${stats.courses} courses${graded ? `, CGPA ${stats.cgpa.toFixed(2)}, ${cls.label.toLowerCase()}` : ''}, persona ${me.name}.`,
    tiles: fillTiles(used, (i) => dot(40 + i * 17, 60, PINK)),
    Front: ({ share, copyLink, restart }) => {
      const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation() }
      return (
        <>
          {/* The phrase without its trailing bullet. */}
          <div className="clip logo" style={{ left: 16, top: 44, width: 358, height: 59 }}>
            <img src={phrase} alt="" style={{ left: 0, top: 0, width: 399.2, height: 58.1 }} />
          </div>
          <In box={courses} c="#F5F5DC">
            <T f="anton" s={84} y={2} x={16} c="inherit" lh={1.2} style={small}>{stats.courses}</T>
            <T f="sans" s={16} y={104} x={16} c="inherit" w={700}>{stats.courses === 1 ? 'course' : 'courses'}</T>
          </In>
          {cgpa && (
            <In box={cgpa} c="#7F011F">
              <T f="anton" s={84} y={2} x={16} c="inherit" lh={1.2}>{stats.cgpa.toFixed(2)}</T>
              <T f="sans" s={16} y={104} x={16} c="inherit" w={700}>CGPA</T>
            </In>
          )}
          {label && (
            <In box={label} c="#FFF5E1">
              <div style={{ height: 66, display: 'grid', placeItems: 'center', font: `${fit('Anton', cls.label, 44, 320)}px/1 'Anton'` }}>{cls.label}</div>
            </In>
          )}
          {best && (
            <In box={best} c="#F5EEDD">
              <T f="sans" s={14} y={14} x={16} c="#84B3CE" w={700}>Best semester</T>
              <T f="sans" s={14} y={137} x={16} c="inherit" w={700}>{top.level}L, {ordinal(top.semester)} semester</T>
            </In>
          )}
          {done && (
            <In box={done} c="#FFFFFF">
              <T f="anton" s={72} y={2} x={16} c="#F5D21F" lh={1.2}>{stats.completion}%</T>
              <T f="sans" s={14} y={84} x={16} c="#F5D21F" w={700}>course completion</T>
              <div className="a" style={{ left: 16, right: 16, top: 120, height: 30, borderRadius: 6, boxShadow: 'inset 0 0 0 2px #F26B2C' }} />
            </In>
          )}
          <In box={who} c={me.fg}>
            <T f="sans" s={14} y={14} x={16} c="inherit" w={700}>Academic persona</T>
            <T f="alegreya" s={76} y={28} x={14} c="inherit" w={900} lh="84px">{me.name}</T>
          </In>
          {/* Takes the place of the buttons on the shared image. */}
          <div className="t shot-only" style={{ left: 0, top: 690, width: 390, textAlign: 'center', font: "54px/1 'Anton'", color: PINK }}>{"WHAT'S YOURS?"}</div>
          <div data-nocapture="">
            <button {...stop} className="pill act" style={{ left: 16, top: 670, width: 358, height: 54, background: PINK, color: BG }} onClick={share}>Share my Wrapped</button>
            <button {...stop} className="pill act" style={{ left: 16, top: 732, width: 173, height: 48, color: PINK, boxShadow: `inset 0 0 0 2px ${PINK}` }} onClick={copyLink}>Copy link</button>
            <button {...stop} className="pill act" style={{ left: 201, top: 732, width: 173, height: 48, color: PINK, boxShadow: `inset 0 0 0 2px ${PINK}` }} onClick={restart}>Watch again</button>
          </div>
        </>
      )
    },
    build({ $, tl }) {
      tl.fromTo($('.logo'), { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, 0.4)
      tl.fromTo($('.info'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: OUT, stagger: 0.08 }, LANDED - 0.2)
      $('.info').forEach((_, i) => tl.call(sfx, ['tick'], LANDED - 0.2 + i * 0.08))
      tl.fromTo($('.act'), { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.4, ease: BACK, stagger: 0.08 }, 1.6)
      tl.call(sfx, ['happy'], 1.6)
    },
  }
}
