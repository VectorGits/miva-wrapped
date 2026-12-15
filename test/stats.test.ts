import { expect, test } from 'vitest'
import { reelStops } from '../src/scenes/cgpa'
import { barLayout } from '../src/scenes/semesters'
import { DEMO, averageCompletion, bestSemester, buildStats, decodeStats, degreeClass, encodeStats } from '../src/stats'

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

test('the CGPA reels end on the real number and never pass it on the way', () => {
  for (const cgpa of [0.07, 1.5, 2.4, 3.99, 4.35, 4.98, 5]) {
    const reels = reelStops(cgpa)
    const shown = [0, 1, 2, 3, 4].map((k) => reels.map((r) => r[k] % 10)).map(([a, b, c]) => a + b / 10 + c / 100)
    expect(shown[4]).toBeCloseTo(cgpa)
    for (const value of shown.slice(0, 4)) expect(value).toBeLessThan(cgpa)
    for (const r of reels) expect([...r].sort((a, b) => a - b)).toEqual(r)
  }
})

test('the latest semester wins a tie', () => {
  expect(bestSemester([{ level: 100, semester: 1, gpa: 4 }, { level: 100, semester: 2, gpa: 4 }, { level: 200, semester: 1, gpa: 3 }])).toBe(1)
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
