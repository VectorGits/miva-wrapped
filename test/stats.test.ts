import { expect, test } from 'vitest'
import { climbPath, gap } from '../src/scenes/cgpa'
import { shots, wallLayout } from '../src/scenes/grades'
import { barLayout } from '../src/scenes/semesters'
import { buildScenes } from '../src/scenes'
import { chartPoints } from '../src/scenes/trend'
import { DEMO, REQUIRED_UNITS, averageCompletion, rankPersonas, bestSemester, biggestJump, buildStats, decodeStats, degreeClass, encodeStats } from '../src/stats'

test('a share link gives back the same stats', () => {
  const stats = { ...DEMO, name: 'Adé', completion: null }
  expect(decodeStats(encodeStats(stats))).toEqual(stats)
})

test('broken or hostile links are refused', () => {
  const link = (value: unknown) => btoa(JSON.stringify(value))
  expect(decodeStats('not a link')).toBeNull()
  expect(decodeStats(link([1, 'x', 1e9, [], 4, [], 10, 1, 'maverick']))).toBeNull()
  expect(decodeStats(link([1, 'x', 5, [], 4, [[100, 3, 4]], 10, 1, 'maverick']))).toBeNull()
  expect(decodeStats(link([1, 'x', 5, [], 4, [], 10, 1, 'hacker']))).toBeNull()
})

test('the CGPA climb ends on the real number and never passes it on the way', () => {
  for (const cgpa of [0, 0.07, 1.5, 2.4, 3.99, 4.35, 4.5, 4.98, 5]) {
    const path = climbPath(cgpa)
    expect(path.at(-1)!.to).toBeCloseTo(cgpa)
    path.forEach((leg, i) => {
      expect(leg.to).toBeLessThanOrEqual(cgpa)
      expect(leg.to).toBeGreaterThanOrEqual(path[i - 1]?.to ?? 0)
    })
  }
  expect([4.98, 5, 4.38, 1.2].map(gap)).toEqual(['0.02 from perfect.', 'A perfect score.', '0.12 from First Class.', '0.30 from Third Class.'])
})

test('the latest semester wins a tie', () => {
  expect(bestSemester([{ level: 100, semester: 1, gpa: 4 }, { level: 100, semester: 2, gpa: 4 }, { level: 200, semester: 1, gpa: 3 }])).toBe(1)
})

test('the grade wall has a tile for every course and stays above the bars', () => {
  for (const total of [1, 7, 54, 300]) {
    const { size, spots } = wallLayout(total)
    expect(spots).toHaveLength(total)
    for (const { x, y } of spots) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + size).toBeLessThanOrEqual(390)
      expect(y).toBeGreaterThanOrEqual(175)
      expect(y + size).toBeLessThanOrEqual(601)
    }
  }
})

test('the target takes one shot per course and finishes on an A', () => {
  for (const [a, of] of [[7, 7], [4, 7], [1, 9], [1, 1], [12, 30]]) {
    const thrown = shots(a, of)
    expect(thrown.filter(Boolean)).toHaveLength(of)
    expect(thrown.filter((t) => t.hit)).toHaveLength(a)
    expect(thrown.at(-1)!.hit).toBe(true)
  }
})

test('degree class boundaries', () => {
  expect([4.5, 4.49, 3.5, 3.49, 2.4, 2.39, 1.5, 1.49].map((g) => degreeClass(g).label)).toEqual([
    'FIRST CLASS', '2ND CLASS UPPER', '2ND CLASS UPPER', '2ND CLASS LOWER', '2ND CLASS LOWER', 'THIRD CLASS', 'THIRD CLASS', 'WARMING UP',
  ])
})

test('completion skips courses without a real activity count', () => {
  expect(averageCompletion([{ activitydata: '1 out of 2 activities completed' }, { activitydata: '0 out of 9' }, {}])).toEqual({ pct: 50, used: 1 })
  expect(averageCompletion([])).toBeNull()
})

test('four levels use the Figma bar positions', () => {
  expect(barLayout(DEMO.semesters).bars.map((b) => Math.round(b.x * 100) / 100)).toEqual([16, 58, 108.67, 150.67, 201.33, 243.33, 294, 336])
})

test('MivaX data: retakes count once, abandoned courses do not count, ungraded semesters are left out', () => {
  const stats = buildStats({
    student: { full_name: 'Test Student' },
    summary: { overall_cgpa: 4.3543 },
    programme_level_enrollment: [
      { level: '200_LEVEL', semesters: [{ semester_type: 'FIRST_SEMESTER', gpa: 0, courses: [{ course_code: 'COS 201', status: 'ENROLLED' }, { course_code: 'COS 202', status: 'ABANDONED' }] }] },
      { level: '100_LEVEL', semesters: [{ semester_type: 'SECOND_SEMESTER', gpa: 4.5333, courses: [{ course_code: 'MIVA-COS 101', status: 'COMPLETED' }, { course_code: 'COS 101', status: 'COMPLETED' }] }] },
    ],
  }, [])
  expect(stats).toMatchObject({ name: 'Test', courses: 2, cgpa: 4.35, semesters: [{ level: 100, semester: 2, gpa: 4.53 }], completion: null })
})

const course = (course_code: string, score: number, symbol: string, status = 'COMPLETED') => ({ course_code, course_name: course_code, status, score, symbol })
const dashboard = {
  student: { programme_name: 'Bachelor of Science in Software Engineering', faculty: 'School of Computing' },
  summary: { course_unit_summary: { completed_unit: 30 } },
  programme_level_enrollment: [
    { level: '100_LEVEL', semesters: [{ semester_type: 'FIRST_SEMESTER', gpa: 4, courses: [course('AAA 101', 30, 'F'), course('BBB 101', 80, 'A'), course('CCC 101', 45, 'D')] }] },
    { level: '200_LEVEL', semesters: [{ semester_type: 'FIRST_SEMESTER', gpa: 4.5, courses: [course('AAA 101', 75, 'A'), course('DDD 201', 80, 'A'), course('EEE 201', 99, 'A', 'AWAITING-RESULT')] }] },
  ],
}

test('course highlights use the latest finished attempt, and never an awaited result', () => {
  const stats = buildStats(dashboard, [])
  expect(stats.best).toMatchObject({ code: 'DDD 201', score: 80 })
  expect(stats.toughest).toMatchObject({ code: 'CCC 101', score: 45 })
  expect(stats.grades).toEqual([{ symbol: 'A', count: 3 }, { symbol: 'D', count: 1 }])
  expect(stats.mostAs).toEqual({ level: 200, semester: 1, a: 2, of: 2, sweeps: 1 })
  expect(stats.programme).toEqual({ name: 'BSc Software Engineering', faculty: 'School of Computing', level: 200 })
})

test('degree progress needs a known requirement for the programme', () => {
  expect(buildStats(dashboard, []).units).toBeNull()
  REQUIRED_UNITS['Bachelor of Science in Software Engineering'] = 120
  expect(buildStats(dashboard, []).units).toEqual({ done: 30, required: 120 })
  delete REQUIRED_UNITS['Bachelor of Science in Software Engineering']
})

test('the biggest jump and its chart match the Figma card', () => {
  expect(biggestJump(DEMO.semesters)).toEqual({ at: 7, by: 0.81 })
  expect(biggestJump([{ level: 100, semester: 1, gpa: 4 }, { level: 100, semester: 2, gpa: 3 }])).toBeNull()
  expect(chartPoints(DEMO.semesters).map((p) => Math.round(p.y * 10) / 10)).toEqual([533.6, 495.2, 504.8, 420, 530.4, 562.4, 648.8, 519.2])
})

test('links made before the newer cards still open', () => {
  const old = btoa(JSON.stringify([1, 'x', 5, [], 4, [], 10, 1, 'maverick']))
  expect(decodeStats(old)).toMatchObject({ courses: 5 })
  expect(decodeStats(old)!.best).toBeUndefined()
  const bad = btoa(JSON.stringify([2, 'x', 5, [], 4, [], 10, 1, 'maverick', [null, null, [['A', -1]], null, null, null]]))
  expect(decodeStats(bad)).toBeNull()
})

test('a card without data is left out', () => {
  const ids = (stats: typeof DEMO) => buildScenes(stats).map((scene) => scene.id)
  const newer = ['start', 'best-course', 'toughest-course', 'trend', 'grades', 'most-as', 'degree']
  expect(ids(DEMO)).toEqual(expect.arrayContaining(newer))
  const { best, toughest, grades, mostAs, units, started, ...older } = DEMO
  expect(ids({ ...older, semesters: [] }).filter((id) => newer.includes(id))).toEqual([])
})

test('the story starts at the earliest semester that has a course', () => {
  const semester = (start: string, status = 'COMPLETED') => ({ semester_type: 'FIRST_SEMESTER', gpa: 0, semester_start_date: start, courses: [{ course_code: 'COS 101', status }] })
  const stats = buildStats({ programme_level_enrollment: [{ level: '200_LEVEL', semesters: [semester('2025-01-06T00:00:00'), semester('2024-09-02T00:00:00'), semester('2023-01-02T00:00:00', 'ABANDONED')] }] }, [])
  expect(stats.started).toBe('2024-09-02')
  expect(decodeStats(encodeStats(stats))!.started).toBe('2024-09-02')
  expect(decodeStats(encodeStats({ ...stats, started: '2024-13-01' }))).toBeNull()
})

test('a one-unit entry does not replace the semester it shares a slot with', () => {
  const sem = (gpa: number, total_credit_unit: number, semester_start_date: string) =>
    ({ semester_type: 'SECOND_SEMESTER', gpa, total_credit_unit, semester_start_date, courses: [] })
  const semesters = [sem(4.11, 18, '2025-09-01'), sem(5, 1, '2026-09-01')]
  expect(buildStats({ programme_level_enrollment: [{ level: '300_LEVEL', semesters }] }, []).semesters).toEqual([{ level: 300, semester: 2, gpa: 4.11 }])
})

test('the climb never stops on the way', () => {
  for (const cgpa of [1.5, 1.51, 2.4, 3.5, 4.35, 4.51, 5]) {
    const legs = climbPath(cgpa)
    legs.forEach((leg, i) => {
      if (i) expect(leg.start).toBeCloseTo(legs[i - 1].end)
      // Still moving where one stretch hands over to the next, and never backwards.
      if (i) expect(leg.ease(0.001)).toBeGreaterThan(0)
      for (let p = 0.05; p <= 1; p += 0.05) expect(leg.ease(p)).toBeGreaterThanOrEqual(leg.ease(p - 0.05) - 1e-9)
    })
  }
})

test('every student gets a persona and, with results, a runner-up', () => {
  const stats = (gpas: number[], extra = {}) => ({ ...DEMO, completion: null, traits: undefined, cgpa: 3, courses: 10,
    semesters: gpas.map((gpa, i) => ({ level: 100 * (1 + Math.floor(i / 2)), semester: (1 + (i % 2)) as 1 | 2, gpa })), ...extra })
  expect(rankPersonas(stats([2, 2.5, 3, 3.6])).persona).toBe('rocket')
  expect(rankPersonas(stats([3, 3.1, 2.9])).persona).toBe('steady')
  expect(rankPersonas(stats([4, 2.5, 3.8, 2.6])).persona).toBe('rollercoaster')
  expect(rankPersonas(stats([], { cgpa: 0, courses: 6 }))).toEqual({ persona: 'explorer', runnerUp: null })
  expect(rankPersonas(stats([4.35, 4.36, 4.3], { cgpa: 4.35 }))).toEqual({ persona: 'steady', runnerUp: 'strategist' })
})

test('the hardest course gets a note that fits its grade, in letters the pen can write', async () => {
  const { toughNote } = await import('../src/scenes/highlights')
  const letters = new Set('0123456789/ abdeopstuychilnr')
  const notes = [95, 70, 69, 60, 59, 50, 49, 45, 44, 40].map(toughNote)
  expect(notes).toEqual(['still an a', 'still an a', 'not bad at all', 'not bad at all', 'but you passed', 'but you passed', 'close call', 'close call', 'by a hair', 'by a hair'])
  for (const note of notes) for (const c of note) expect(letters.has(c)).toBe(true)
})

test('the best course gets a note that fits its grade, in letters the pen can write', async () => {
  const { bestNote } = await import('../src/scenes/highlights')
  const letters = new Set('0123456789/ abdeopstuychilnr')
  const notes = [100, 90, 89, 80, 79, 70, 69, 60, 59, 50, 49].map(bestNote)
  expect(new Set(notes).size).toBe(6)
  for (const note of notes) for (const c of note) expect(letters.has(c)).toBe(true)
})
