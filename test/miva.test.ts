import { afterEach, expect, test, vi } from 'vitest'
import { signIn } from '../src/miva'

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
const dashboard = {
  student: { full_name: 'Ada Obi' },
  summary: { overall_cgpa: 4.2 },
  programme_level_enrollment: [
    { level: '100', semesters: [{ semester_type: 'FIRST_SEMESTER', gpa: 4.2, courses: [{ course_code: 'MIVA-COS 101', status: 'COMPLETED', score: 80, symbol: 'A' }] }] },
  ],
}
const serve = (...replies: Response[]) => {
  const fetch = vi.fn()
  replies.forEach((r) => fetch.mockResolvedValueOnce(r))
  vi.stubGlobal('fetch', fetch)
  return fetch
}
afterEach(() => vi.unstubAllGlobals())

test('signing in reads the dashboard with the token and builds the stats', async () => {
  const fetch = serve(reply(200, { data: { access_token: 'tok' } }), reply(200, { status: 'OK', data: dashboard }))
  const stats = await signIn(' ada@example.com ', 'pw')
  expect(stats).toMatchObject({ name: 'Ada', cgpa: 4.2, courses: 1, completion: null })
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ email: 'ada@example.com', password: 'pw' })
  expect(fetch.mock.calls[1][1].headers.Authorization).toBe('Bearer tok')
})

test('failures are explained', async () => {
  serve(reply(401, {}))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('did not work')
  serve(reply(500, {}))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('could not sign you in')
  serve(reply(200, { data: { access_token: 'tok' } }), reply(500, {}))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('did not send your records')
  serve(reply(200, { data: { access_token: 'tok' } }), reply(200, { data: {} }))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('no courses')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('Could not reach Miva')
})

test('course progress gives the completion card, and its failure does not stop sign-in', async () => {
  const sis = () => [reply(200, { data: { access_token: 'tok' } }), reply(200, { data: dashboard })]
  serve(...sis(), reply(200, { token: 'w' }), reply(200, { userid: 7 }), reply(200, [{ progress: 50 }, { progress: 100 }, { progress: null }]))
  expect(await signIn('a@example.com', 'x')).toMatchObject({ completion: 75, completionCourses: 2 })
  serve(...sis(), reply(200, { error: 'Invalid login' }))
  expect(await signIn('a@example.com', 'x')).toMatchObject({ completion: null })
})
