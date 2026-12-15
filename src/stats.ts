// Everything the story shows, plus the rules that turn MivaX API data into it.

export interface SemesterStat {
  level: number
  semester: 1 | 2
  gpa: number
}

export interface WrappedStats {
  name: string
  courses: number
  codes: string[]
  cgpa: number
  /** Graded semesters, oldest first. */
  semesters: SemesterStat[]
  /** Average LMS completion in percent, or null when there is no activity data. */
  completion: number | null
  completionCourses: number
  persona: PersonaId
}

export const PERSONAS = [
  { id: 'scholar', name: 'Scholar', bg: '#235FEF', fg: '#99CBFF', tagline: 'Top marks, every time.' },
  { id: 'finisher', name: 'Finisher', bg: '#00315F', fg: '#235FEF', tagline: 'You start it, you end it.' },
  { id: 'strategist', name: 'Strategist', bg: '#A81010', fg: '#E51B2C', tagline: 'Every move was planned.' },
  { id: 'maverick', name: 'Maverick', bg: '#FFCB3C', fg: '#C05A22', tagline: 'Fewer clicks. Big grades.' },
  { id: 'comeback', name: 'Comeback', bg: '#A5D98A', fg: '#2E8F3A', tagline: 'Down, but never out.' },
  { id: 'explorer', name: 'Explorer', bg: '#BCCB00', fg: '#268237', tagline: 'A bit of everything.' },
  { id: 'sprinter', name: 'Sprinter', bg: '#FF5A00', fg: '#FFA030', tagline: 'Full load. Full speed.' },
] as const
export type PersonaId = (typeof PERSONAS)[number]['id']

/** The placeholder student from the Figma file. */
export const DEMO: WrappedStats = {
  name: '',
  courses: 54,
  codes: [
    'COS 201', 'IFT 211', 'CSC 203', 'ENT 211', 'SEN 201', 'MTH 201',
    'MTH 202', 'GST 212', 'INS 204', 'ICT 305', 'COS 202', 'IFT 212',
    'GST 111', 'PHY 101', 'COS 101',
  ],
  cgpa: 4.98,
  semesters: [
    { level: 100, semester: 1, gpa: 4.29 },
    { level: 100, semester: 2, gpa: 4.53 },
    { level: 200, semester: 1, gpa: 4.47 },
    { level: 200, semester: 2, gpa: 5 },
    { level: 300, semester: 1, gpa: 4.31 },
    { level: 300, semester: 2, gpa: 4.11 },
    { level: 400, semester: 1, gpa: 3.57 },
    { level: 400, semester: 2, gpa: 4.38 },
  ],
  completion: 28,
  completionCourses: 16,
  persona: 'maverick',
}

export interface DegreeClass {
  label: string
  shout: string
  sub: string
  band: string
  party: boolean
}

/** Nigerian 5-point classification. */
export function degreeClass(cgpa: number): DegreeClass {
  if (cgpa >= 4.5) return { label: 'FIRST CLASS', shout: 'you genius!', sub: 'Take a bow. You earned it.', band: 'BIG BRAIN', party: true }
  if (cgpa >= 3.5) return { label: '2ND CLASS UPPER', shout: 'so solid!', sub: 'First class is right there.', band: 'STRONG WORK', party: true }
  if (cgpa >= 2.4) return { label: '2ND CLASS LOWER', shout: 'still standing!', sub: 'Plenty of room to climb.', band: 'KEEP CLIMBING', party: true }
  if (cgpa >= 1.5) return { label: 'THIRD CLASS', shout: 'keep pushing!', sub: 'The next semester is yours.', band: 'NOT DONE YET', party: false }
  return { label: 'WARMING UP', shout: 'hang in there!', sub: 'Every comeback starts somewhere.', band: 'NOT DONE YET', party: false }
}

/** Best semester; on a tie the most recent one wins. */
export function bestSemester(list: SemesterStat[]): number {
  let best = 0
  list.forEach((s, i) => {
    if (s.gpa >= list[best].gpa) best = i
  })
  return best
}

export const ordinal = (n: number) => (n === 1 ? '1st' : '2nd')

// ---------- MivaX API -> WrappedStats ----------

interface ApiCourse {
  course_code: string
  status: string
}
interface ApiSemester {
  semester_type: string
  gpa: number
  semester_start_date?: string | null
  courses?: ApiCourse[]
}
export interface ApiDashboard {
  student?: { full_name?: string }
  summary?: { overall_cgpa?: number }
  programme_level_enrollment?: { level: string; semesters?: ApiSemester[] }[]
}
export interface ApiProgress {
  activitydata?: string
  progress_text?: string
}

const cleanCode = (code: string) => code.replace(/^MIVA-/, '').trim()

/** Mean of completed/total over courses with a real activity count (see MOTION_NOTES, screen 06). */
export function averageCompletion(rows: ApiProgress[]): { pct: number; used: number } | null {
  const ratios: number[] = []
  for (const row of rows) {
    const m = /(\d+) out of (\d+)/.exec(row.activitydata ?? '')
    if (!m) continue
    const done = Number(m[1])
    const total = Number(m[2])
    // A zero count next to a non-zero % is the LMS losing history, not a real zero.
    if (!total || !done) continue
    ratios.push(Math.min(1, done / total))
  }
  if (!ratios.length) return null
  return { pct: Math.round((100 * ratios.reduce((a, b) => a + b, 0)) / ratios.length), used: ratios.length }
}

export function pickPersona(s: Omit<WrappedStats, 'persona'>): PersonaId {
  const gpas = s.semesters.map((x) => x.gpa)
  const last = gpas.at(-1) ?? 0
  const low = Math.min(...gpas.slice(0, -1), 5)
  const perSemester = s.semesters.length ? s.courses / s.semesters.length : 0
  if (s.completion !== null && s.completion < 50 && s.cgpa >= 4) return 'maverick'
  if (s.cgpa >= 4.5) return 'scholar'
  if (s.completion !== null && s.completion >= 85) return 'finisher'
  if (gpas.length > 2 && last - low >= 0.7) return 'comeback'
  if (s.cgpa >= 3.5) return 'strategist'
  if (perSemester >= 8) return 'sprinter'
  return 'explorer'
}

export function buildStats(dash: ApiDashboard, progress: ApiProgress[]): WrappedStats {
  const codes = new Set<string>()
  const graded: (SemesterStat & { start: string })[] = []
  for (const level of dash.programme_level_enrollment ?? []) {
    for (const sem of level.semesters ?? []) {
      for (const c of sem.courses ?? []) if (c.status !== 'ABANDONED') codes.add(cleanCode(c.course_code))
      if (sem.gpa > 0) {
        graded.push({
          level: parseInt(level.level, 10),
          semester: sem.semester_type === 'SECOND_SEMESTER' ? 2 : 1,
          gpa: Math.round(sem.gpa * 100) / 100,
          start: sem.semester_start_date ?? '',
        })
      }
    }
  }
  graded.sort((a, b) => a.level - b.level || a.semester - b.semester || a.start.localeCompare(b.start))
  // A repeated semester keeps its latest attempt.
  const unique = new Map(graded.map(({ start: _start, ...s }) => [`${s.level}-${s.semester}`, s]))
  const completion = averageCompletion(progress)
  const base = {
    name: (dash.student?.full_name ?? '').trim().split(/\s+/)[0] ?? '',
    courses: codes.size,
    codes: [...codes],
    cgpa: Math.floor((dash.summary?.overall_cgpa ?? 0) * 100) / 100,
    semesters: [...unique.values()],
    completion: completion?.pct ?? null,
    completionCourses: completion?.used ?? 0,
  }
  return { ...base, persona: pickPersona(base) }
}

// ---------- Share links ----------
// The stats live in the URL fragment, which browsers never send to a server.

export function encodeStats(s: WrappedStats): string {
  const compact = [
    1, s.name, s.courses, s.codes.slice(0, 18), s.cgpa,
    s.semesters.map((x) => [x.level, x.semester, x.gpa]),
    s.completion, s.completionCourses, s.persona,
  ]
  const bytes = new TextEncoder().encode(JSON.stringify(compact))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Returns null for anything that is not a well-formed link. */
export function decodeStats(text: string): WrappedStats | null {
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
    const [v, name, courses, codes, cgpa, semesters, completion, completionCourses, persona] = raw
    const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && x >= lo && x <= hi
    if (v !== 1 || typeof name !== 'string' || name.length > 40) return null
    if (!Number.isInteger(courses) || !num(courses, 0, 999) || !num(cgpa, 0, 5)) return null
    if (!Array.isArray(codes) || codes.length > 18 || codes.some((c) => typeof c !== 'string' || c.length > 12)) return null
    if (!Array.isArray(semesters) || semesters.length > 10) return null
    if (semesters.some((x) => ![100, 200, 300, 400, 500].includes(x[0]) || ![1, 2].includes(x[1]) || !num(x[2], 0, 5))) return null
    if (completion !== null && (!Number.isInteger(completion) || !num(completion, 0, 100))) return null
    if (!num(completionCourses, 0, 999) || !PERSONAS.some((p) => p.id === persona)) return null
    return {
      name, courses, codes, cgpa, completion, completionCourses, persona,
      semesters: semesters.map(([level, semester, gpa]) => ({ level, semester, gpa })),
    }
  } catch {
    return null
  }
}
