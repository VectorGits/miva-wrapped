// Everything the story shows, plus the rules that turn MivaX API data into it.

export interface SemesterStat {
  level: number
  semester: 1 | 2
  gpa: number
}

export interface CourseMark {
  code: string
  name: string
  score: number
  symbol: string
  level: number
  semester: 1 | 2
}

export interface Programme {
  name: string
  faculty: string
  level: number
}

export interface WrappedStats {
  name: string
  courses: number
  /** Every course taken, so the courses card can show each one. */
  codes: string[]
  cgpa: number
  /** Graded semesters, oldest first. */
  semesters: SemesterStat[]
  /** Average LMS completion in percent, or null when there is no activity data. */
  completion: number | null
  completionCourses: number
  persona: PersonaId
  /** The persona the student is closest to after their own. */
  runnerUp?: PersonaId | null
  /** Counts that some personas are earned with. */
  traits?: Traits
  // Optional: older links and local/me.json files do not have these. A missing one leaves its card out.
  best?: CourseMark | null
  /** The lowest score that was still a pass. */
  toughest?: CourseMark | null
  /** How many finished courses got each letter, A first. */
  grades?: { symbol: string; count: number }[]
  /** The semester with most A's; `sweeps` is how many semesters were all A's. */
  mostAs?: { level: number; semester: 1 | 2; a: number; of: number; sweeps?: number } | null
  units?: { done: number; required: number } | null
  programme?: Programme | null
  /** The day the first semester began, as YYYY-MM-DD. */
  started?: string | null
}

export interface Traits {
  /** Scores of 90 and above. */
  nineties: number
  /** Scores on a grade line or one above it. */
  onTheLine: number
  /** The subject with the most courses among those where every mark is an A. */
  specialist: { subject: string; count: number } | null
}

export const PERSONAS = [
  { id: 'scholar', name: 'Scholar', bg: '#235FEF', fg: '#99CBFF', tagline: 'Top marks, every time.' },
  { id: 'finisher', name: 'Finisher', bg: '#00315F', fg: '#235FEF', tagline: 'You start it, you end it.' },
  { id: 'strategist', name: 'Strategist', bg: '#A81010', fg: '#E51B2C', tagline: 'Every move was planned.' },
  { id: 'maverick', name: 'Maverick', bg: '#FFCB3C', fg: '#C05A22', tagline: 'Fewer clicks. Big grades.' },
  { id: 'comeback', name: 'Comeback', bg: '#A5D98A', fg: '#2E8F3A', tagline: 'Down, but never out.' },
  { id: 'explorer', name: 'Explorer', bg: '#BCCB00', fg: '#268237', tagline: 'A bit of everything.' },
  { id: 'sprinter', name: 'Sprinter', bg: '#FF5A00', fg: '#FFA030', tagline: 'Full load. Full speed.' },
  { id: 'rocket', name: 'Rocket', bg: '#2B1B6B', fg: '#8F7BFF', tagline: 'Only way is up.' },
  { id: 'steady', name: 'Steady Hand', bg: '#0F6E6E', fg: '#7ADFCB', tagline: 'Never a wobble.' },
  { id: 'rollercoaster', name: 'Rollercoaster', bg: '#7A1FA2', fg: '#E7A6FF', tagline: 'Never a dull semester.' },
  { id: 'perfectionist', name: 'Perfectionist', bg: '#111111', fg: '#D9B44A', tagline: 'Good isn’t enough.' },
  { id: 'clutch', name: 'Clutch', bg: '#0B7A3B', fg: '#B8F2C9', tagline: 'Just in time, every time.' },
  { id: 'specialist', name: 'Specialist', bg: '#8A3B12', fg: '#FFB37A', tagline: 'You found your thing.' },
] as const
export type PersonaId = (typeof PERSONAS)[number]['id']

/** The placeholder student from the Figma file. */
export const DEMO: WrappedStats = {
  name: '',
  courses: 54,
  codes: [
    'COS 101', 'SEN 206', 'GST 102', 'DTS 304', 'SEN 203', 'MTH 201', 'INS 204', 'CSC 309', 'SEN 406',
    'IFT 212', 'CSC 208', 'SEN 403', 'PHY 107', 'CSC 203', 'SEN 306', 'GST 312', 'COS 201', 'SEN 303',
    'GST 112', 'CYB 201', 'SEN 205', 'GST 101', 'ICT 305', 'SEN 201', 'MTH 102', 'ENT 312', 'CSC 301',
    'SEN 405', 'IFT 211', 'CSC 206', 'SEN 402', 'PHY 102', 'CSC 201', 'SEN 305', 'GST 212', 'COS 102',
    'SEN 301', 'GST 111', 'STA 111', 'SEN 204', 'MTH 202', 'INS 401', 'CSC 401', 'MTH 101', 'ENT 211',
    'CSC 299', 'SEN 404', 'PHY 108', 'CSC 205', 'SEN 401', 'PHY 101', 'COS 202', 'SEN 304', 'GST 211',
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
  runnerUp: 'scholar',
  traits: { nineties: 3, onTheLine: 4, specialist: null },
  best: { code: 'COS 201', name: 'Computer Programming I', score: 97, symbol: 'A', level: 200, semester: 1 },
  toughest: { code: 'MTH 202', name: 'Elementary Differential Equations', score: 52, symbol: 'C', level: 200, semester: 2 },
  grades: [{ symbol: 'A', count: 38 }, { symbol: 'B', count: 13 }, { symbol: 'C', count: 3 }],
  mostAs: { level: 200, semester: 2, a: 7, of: 7, sweeps: 1 },
  units: { done: 126, required: 160 },
  programme: { name: 'BSc Computer Science', faculty: 'School of Computing', level: 400 },
  started: '2024-01-08',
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

/** The largest rise from one graded semester to the next; on a tie the most recent one wins. */
export function biggestJump(list: SemesterStat[]): { at: number; by: number } | null {
  let jump: { at: number; by: number } | null = null
  for (let i = 1; i < list.length; i++) {
    const by = Math.round((list[i].gpa - list[i - 1].gpa) * 100) / 100
    if (by > 0 && (!jump || by >= jump.by)) jump = { at: i, by }
  }
  return jump
}

/**
 * Units each programme needs to graduate, keyed by the API's programme_name. The API's own two
 * "minimum_unit_required" figures contradict each other, so neither is used.
 * A programme that is not listed here gets no degree progress card.
 */
export const REQUIRED_UNITS: Record<string, number> = {}

// ---------- MivaX API -> WrappedStats ----------

interface ApiCourse {
  course_code: string
  status: string
  course_name?: string
  score?: number | null
  symbol?: string
}
interface ApiSemester {
  semester_type: string
  gpa: number
  semester_start_date?: string | null
  total_credit_unit?: number
  courses?: ApiCourse[]
}
export interface ApiDashboard {
  student?: { full_name?: string; programme_name?: string; faculty?: string }
  summary?: { overall_cgpa?: number; course_unit_summary?: { completed_unit?: number } }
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

/** Grade lines: a score here, or one above, only just made it into its letter. */
const LINES = [40, 45, 50, 60, 70]

export function traitsOf(marks: { code: string; score: number; symbol: string }[]): Traits {
  const subjects = new Map<string, string[]>()
  for (const m of marks) {
    const subject = m.code.split(' ')[0]
    subjects.set(subject, [...(subjects.get(subject) ?? []), m.symbol])
  }
  let specialist: Traits['specialist'] = null
  for (const [subject, symbols] of subjects) {
    // General studies is not a speciality.
    if (subject === 'GST' || symbols.some((x) => x !== 'A')) continue
    if (!specialist || symbols.length > specialist.count) specialist = { subject, count: symbols.length }
  }
  return {
    nineties: marks.filter((m) => m.score >= 90).length,
    onTheLine: marks.filter((m) => LINES.some((line) => m.score === line || m.score === line + 1)).length,
    specialist,
  }
}

/**
 * Everyone's persona and the next closest one. Each rule says how near the student is to it, where 1 or more
 * means it is theirs; the first rule met, in this order, wins.
 */
export function rankPersonas(s: Omit<WrappedStats, 'persona'>): { persona: PersonaId; runnerUp: PersonaId | null } {
  const gpas = s.semesters.map((x) => x.gpa)
  const changes = gpas.slice(1).map((g, i) => Math.round((g - gpas[i]) * 100) / 100)
  let rises = 0
  let longest = 0
  for (const change of changes) {
    rises = change > 0 ? rises + 1 : 0
    longest = Math.max(longest, rises)
  }
  const enough = gpas.length > 2
  const spread = enough ? Math.round((Math.max(...gpas) - Math.min(...gpas)) * 100) / 100 : 0
  const climbed = enough ? Math.round((gpas[gpas.length - 1] - Math.min(...gpas.slice(0, -1))) * 100) / 100 : 0
  const done = s.completion
  const rules: [PersonaId, number][] = [
    ['maverick', done === null ? 0 : Math.min(s.cgpa / 4, done < 50 ? 1 : (100 - done) / 51)],
    ['perfectionist', (s.traits?.nineties ?? 0) / 5],
    ['scholar', s.cgpa / 4.5],
    ['specialist', (s.traits?.specialist?.count ?? 0) / 4],
    ['rocket', longest / 3],
    ['finisher', (done ?? 0) / 85],
    ['comeback', climbed / 0.7],
    ['rollercoaster', Math.min(Math.max(0, ...changes), Math.max(0, ...changes.map((c) => -c)))],
    ['clutch', (s.traits?.onTheLine ?? 0) / 5],
    ['steady', !enough ? 0 : spread <= 0.3 ? 1 : 0.3 / spread],
    ['strategist', s.cgpa / 3.5],
    ['sprinter', (gpas.length ? s.courses / gpas.length : 0) / 8],
  ]
  const met = rules.filter(([, near]) => near >= 1)
  const persona = met[0]?.[0] ?? 'explorer'
  const closest = rules.filter(([, near]) => near > 0 && near < 1).sort((a, b) => b[1] - a[1])
  return { persona, runnerUp: met[1]?.[0] ?? closest[0]?.[0] ?? (persona === 'explorer' ? null : 'explorer') }
}

type Mark = CourseMark & { start: string }

/** Highlights from finished courses. */
function courseHighlights(marks: Mark[]) {
  const order = (a: Mark, b: Mark) => a.level - b.level || a.semester - b.semester || a.start.localeCompare(b.start)
  // A retaken course keeps its latest attempt.
  const latest = [...new Map([...marks].sort(order).map((m) => [m.code, m])).values()].sort(order)
  const strip = ({ start: _start, ...m }: Mark): CourseMark => m

  // On a tie the most recent course wins.
  let best: Mark | null = null
  let toughest: Mark | null = null
  for (const m of latest) {
    if (!best || m.score >= best.score) best = m
    if (m.symbol !== 'F' && (!toughest || m.score <= toughest.score)) toughest = m
  }

  const grades = ['A', 'B', 'C', 'D', 'E', 'F']
    .map((symbol) => ({ symbol, count: latest.filter((m) => m.symbol === symbol).length }))
    .filter((g) => g.count)

  // An all-A semester beats a bigger pile of A's with something else in it.
  let mostAs: WrappedStats['mostAs'] = null
  const sweeps = new Set<string>()
  const rank = (a: number, of: number) => (a === of && of >= 3 ? 1000 : 0) + a
  for (const m of latest) {
    const same = latest.filter((x) => x.level === m.level && x.semester === m.semester)
    const a = same.filter((x) => x.symbol === 'A').length
    if (a === same.length && same.length > 1) sweeps.add(`${m.level}-${m.semester}`)
    if (a && (!mostAs || rank(a, same.length) >= rank(mostAs.a, mostAs.of))) mostAs = { level: m.level, semester: m.semester, a, of: same.length }
  }
  if (mostAs) mostAs.sweeps = sweeps.size

  return {
    best: best ? strip(best) : null,
    toughest: toughest && toughest.code !== best!.code ? strip(toughest) : null,
    grades,
    mostAs,
    traits: traitsOf(latest),
  }
}

const DAY = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

/** "Bachelor of Science in X" reads as "BSc X". */
const shortProgramme = (name: string) => name.replace(/^Bachelor of Science(?: \(Hons\))? in /i, 'BSc ').slice(0, 80)

export function buildStats(dash: ApiDashboard, progress: ApiProgress[]): WrappedStats {
  const codes = new Set<string>()
  const graded: (SemesterStat & { start: string; units: number })[] = []
  const marks: Mark[] = []
  let reached = 0
  let started = ''
  for (const level of dash.programme_level_enrollment ?? []) {
    for (const sem of level.semesters ?? []) {
      const at = {
        level: parseInt(level.level, 10),
        semester: sem.semester_type === 'SECOND_SEMESTER' ? (2 as const) : (1 as const),
        start: sem.semester_start_date ?? '',
      }
      for (const c of sem.courses ?? []) {
        if (c.status === 'ABANDONED') continue
        const code = cleanCode(c.course_code)
        codes.add(code)
        reached = Math.max(reached, at.level)
        const day = at.start.slice(0, 10)
        if (DAY.test(day) && (!started || day < started)) started = day
        // Only finished courses: a result that is still awaited must not show up early.
        if (c.status !== 'COMPLETED' || typeof c.score !== 'number' || !c.symbol) continue
        marks.push({ ...at, code: code.slice(0, 12), name: (c.course_name ?? '').trim().slice(0, 80), score: Math.round(c.score), symbol: c.symbol })
      }
      // A semester with graded units counts even at 0.00.
      const units = sem.total_credit_unit ?? 0
      if (sem.gpa > 0 || units > 0) graded.push({ ...at, units, gpa: Math.round(sem.gpa * 100) / 100 })
    }
  }
  graded.sort((a, b) => a.level - b.level || a.semester - b.semester || a.start.localeCompare(b.start))
  // The API can list one semester twice, e.g. a second entry holding a single 1-unit course. The entry with the
  // most units is the semester's real result; between equals (a repeat) the latest wins.
  const unique = new Map<string, SemesterStat & { units: number }>()
  for (const { start: _start, ...s } of graded) {
    const key = `${s.level}-${s.semester}`
    if (s.units >= (unique.get(key)?.units ?? 0)) unique.set(key, s)
  }
  const completion = averageCompletion(progress)
  const programmeName = (dash.student?.programme_name ?? '').trim()
  const done = dash.summary?.course_unit_summary?.completed_unit ?? 0
  const required = REQUIRED_UNITS[programmeName]
  const base = {
    ...courseHighlights(marks),
    units: required && done > 0 ? { done: Math.min(done, required), required } : null,
    programme: programmeName && reached
      ? { name: shortProgramme(programmeName), faculty: (dash.student?.faculty ?? '').trim().slice(0, 80), level: reached }
      : null,
    started: started || null,
    name: (dash.student?.full_name ?? '').trim().split(/\s+/)[0]?.slice(0, 40) ?? '',
    courses: codes.size,
    codes: [...codes],
    cgpa: Math.floor((dash.summary?.overall_cgpa ?? 0) * 100) / 100,
    semesters: [...unique.values()].map(({ units: _units, ...s }) => s),
    completion: completion?.pct ?? null,
    completionCourses: completion?.used ?? 0,
  }
  return { ...base, ...rankPersonas(base) }
}

// ---------- Share links ----------
// The stats live in the URL fragment, which browsers never send to a server.

/** Well above a whole degree, and still a link of a sensible length. */
const MAX_CODES = 120

export function encodeStats(s: WrappedStats): string {
  const mark = (m?: CourseMark | null) => (m ? [m.code, m.name, m.score, m.symbol, m.level, m.semester] : null)
  const extras = [
    mark(s.best),
    mark(s.toughest),
    (s.grades ?? []).map((g) => [g.symbol, g.count]),
    s.mostAs ? [s.mostAs.level, s.mostAs.semester, s.mostAs.a, s.mostAs.of, s.mostAs.sweeps ?? 0] : null,
    s.units ? [s.units.done, s.units.required] : null,
    s.programme ? [s.programme.name, s.programme.faculty, s.programme.level] : null,
    s.started ?? null,
    s.traits ? [s.traits.nineties, s.traits.onTheLine, s.traits.specialist && [s.traits.specialist.subject, s.traits.specialist.count]] : null,
    s.runnerUp ?? null,
  ]
  const compact = [
    2, s.name, s.courses, s.codes.slice(0, MAX_CODES), s.cgpa,
    s.semesters.map((x) => [x.level, x.semester, x.gpa]),
    s.completion, s.completionCourses, s.persona, extras,
  ]
  const bytes = new TextEncoder().encode(JSON.stringify(compact))
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const LEVELS = [100, 200, 300, 400, 500]
const num = (x: unknown, lo: number, hi: number) => typeof x === 'number' && x >= lo && x <= hi
const str = (x: unknown, max: number) => typeof x === 'string' && x.length <= max
const term = (level: unknown, semester: unknown) => LEVELS.includes(level as number) && [1, 2].includes(semester as number)

/** The newer cards' part of a link. Throws on anything out of shape, which decodeStats turns into null. */
function decodeExtras(raw: any): Partial<WrappedStats> {
  const must = (ok: boolean) => {
    if (!ok) throw new Error('bad link')
  }
  const [best, toughest, grades, mostAs, units, programme, started = null, traits = null, runnerUp = null] = raw
  const mark = (m: any): CourseMark | null => {
    if (m === null) return null
    const [code, name, score, symbol, level, semester] = m
    must(str(code, 12) && str(name, 80) && num(score, 0, 100) && str(symbol, 2) && term(level, semester))
    return { code, name, score, symbol, level, semester }
  }
  must(Array.isArray(grades) && grades.length <= 6 && grades.every((g) => str(g[0], 2) && num(g[1], 1, 999)))
  if (mostAs !== null) must(term(mostAs[0], mostAs[1]) && num(mostAs[2], 1, 30) && num(mostAs[3], mostAs[2], 30))
  if (units !== null) must(num(units[1], 1, 999) && num(units[0], 0, units[1]))
  if (programme !== null) must(str(programme[0], 80) && str(programme[1], 80) && LEVELS.includes(programme[2]))
  if (started !== null) must(str(started, 10) && DAY.test(started))
  if (mostAs?.[4] !== undefined) must(num(mostAs[4], 0, 20))
  if (traits !== null) must(num(traits[0], 0, 999) && num(traits[1], 0, 999) && (traits[2] === null || (str(traits[2][0], 12) && num(traits[2][1], 1, 999))))
  if (runnerUp !== null) must(PERSONAS.some((x) => x.id === runnerUp))
  return {
    best: mark(best),
    toughest: mark(toughest),
    grades: grades.map(([symbol, count]: [string, number]) => ({ symbol, count })),
    mostAs: mostAs && { level: mostAs[0], semester: mostAs[1], a: mostAs[2], of: mostAs[3], ...(mostAs[4] === undefined ? {} : { sweeps: mostAs[4] }) },
    units: units && { done: units[0], required: units[1] },
    programme: programme && { name: programme[0], faculty: programme[1], level: programme[2] },
    started,
    runnerUp,
    ...(traits === null ? {} : {
      traits: { nineties: traits[0], onTheLine: traits[1], specialist: traits[2] && { subject: traits[2][0], count: traits[2][1] } },
    }),
  }
}

/** Returns null for anything that is not a well-formed link. */
export function decodeStats(text: string): WrappedStats | null {
  try {
    const bin = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
    const [v, name, courses, codes, cgpa, semesters, completion, completionCourses, persona, extras] = raw
    if ((v !== 1 && v !== 2) || typeof name !== 'string' || name.length > 40) return null
    if (!Number.isInteger(courses) || !num(courses, 0, 999) || !num(cgpa, 0, 5)) return null
    if (!Array.isArray(codes) || codes.length > MAX_CODES || codes.some((c) => typeof c !== 'string' || c.length > 12)) return null
    if (!Array.isArray(semesters) || semesters.length > 10) return null
    if (semesters.some((x) => !term(x[0], x[1]) || !num(x[2], 0, 5))) return null
    if (completion !== null && (!Number.isInteger(completion) || !num(completion, 0, 100))) return null
    if (!num(completionCourses, 0, 999) || !PERSONAS.some((p) => p.id === persona)) return null
    return {
      name, courses, codes, cgpa, completion, completionCourses, persona,
      semesters: semesters.map(([level, semester, gpa]) => ({ level, semester, gpa })),
      ...(v === 2 ? decodeExtras(extras) : {}),
    }
  } catch {
    return null
  }
}
