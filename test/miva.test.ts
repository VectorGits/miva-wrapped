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

/** Answers each request by its address, whatever order they arrive in. A route with no answers left fails like a dead network. */
function serve(routes: Record<string, Response[]>) {
  const fetch = vi.fn(async (url: string, _init?: RequestInit) => {
    const route = Object.keys(routes).find((r) => url.includes(r))
    const next = route && routes[route].shift()
    if (!next) throw new TypeError('offline')
    return next
  })
  vi.stubGlobal('fetch', fetch)
  return fetch
}
const asked = (fetch: ReturnType<typeof serve>, part: string) => (fetch.mock.calls as any[][]).filter(([url]) => String(url).includes(part))

const sis = (extra: Record<string, Response[]> = {}) => ({
  '/auth/login': [reply(200, { data: { access_token: 'tok' } })],
  '/student/dashboard': [reply(200, { status: 'OK', data: dashboard })],
  ...extra,
})
afterEach(() => vi.unstubAllGlobals())

test('signing in reads the dashboard with the token and builds the stats', async () => {
  const fetch = serve(sis())
  const { stats } = await signIn(' ada@example.com ', 'pw')
  expect(stats).toMatchObject({ name: 'Ada', cgpa: 4.2, courses: 1, completion: null })
  expect(JSON.parse(asked(fetch, '/auth/login')[0][1].body)).toEqual({ email: 'ada@example.com', password: 'pw' })
  expect(asked(fetch, '/student/dashboard')[0][1].headers.Authorization).toBe('Bearer tok')
})

test('failures are explained', async () => {
  serve({ '/auth/login': [reply(401, {})] })
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('did not work')
  serve({ '/auth/login': [reply(500, {})] })
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('could not sign you in')
  serve({ '/auth/login': [reply(200, { data: { access_token: 'tok' } })], '/student/dashboard': [reply(500, {})] })
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('did not send your records')
  serve({ '/auth/login': [reply(200, { data: { access_token: 'tok' } })], '/student/dashboard': [reply(200, { data: {} })] })
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('no courses')
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  await expect(signIn('a@example.com', 'x')).rejects.toThrow('Could not reach Miva')
})

test('course progress gives the completion card, and its failure does not stop sign-in', async () => {
  serve(sis({
    '/login/token.php': [reply(200, { token: 'w' })],
    '/webservice/rest/server.php': [reply(200, { userid: 7 }), reply(200, [{ progress: 50 }, { progress: 100 }, { progress: null }])],
  }))
  expect((await signIn('a@example.com', 'x')).stats).toMatchObject({ completion: 75, completionCourses: 2 })
  serve(sis({ '/login/token.php': [reply(200, { error: 'Invalid login', errorcode: 'invalidlogin' })] }))
  const failed = await signIn('a@example.com', 'x')
  expect(failed.stats.completion).toBeNull()
  expect(failed.notice).toContain('invalidlogin')
})

test('MivaX is asked for course activity only when allowed and Miva\'s own course site gave none', async () => {
  const mivax = () => ({
    '/login/token.php': [reply(200, { error: 'Invalid login', errorcode: 'invalidlogin' })],
    '/login': [reply(200, { sessionId: 'abc' })],
    '/courses/abc': [reply(200, { courses: [{ activitydata: '4 out of 10 activities completed' }, { activitydata: '5 out of 10 activities completed' }] })],
  })
  const steps: string[] = []
  const fetch = serve(sis(mivax()))
  const { stats, notice } = await signIn('a@example.com', 'x', { useMivax: true, onStep: (text) => steps.push(text) })
  expect(stats).toMatchObject({ completion: 45, completionCourses: 2 })
  expect(notice).toBeNull()
  expect(steps).toHaveLength(1)
  expect(asked(fetch, 'marvelly.com.ng/login')).toHaveLength(2)
  expect(asked(fetch, 'marvelly.com.ng/login').at(-1)?.[1]).toMatchObject({ method: 'DELETE' })

  const quiet = serve(sis(mivax()))
  const without = await signIn('a@example.com', 'x')
  expect(without.stats.completion).toBeNull()
  expect(without.notice).toContain('No completion card')
  expect(asked(quiet, 'marvelly')).toHaveLength(0)

  // Miva's own course site gave progress, so the outside server is never asked.
  const own = serve(sis({ '/login/token.php': [reply(200, { token: 'w' })], '/webservice/rest/server.php': [reply(200, { userid: 7 }), reply(200, [{ progress: 50 }])] }))
  expect((await signIn('a@example.com', 'x', { useMivax: true })).stats.completion).toBe(50)
  expect(asked(own, 'marvelly')).toHaveLength(0)
})

test('a MivaX failure says why', async () => {
  serve(sis({ '/login/token.php': [reply(200, { errorcode: 'invalidlogin' })], 'marvelly.com.ng/login': [reply(500, { error: 'Timeout waiting for Moodle session landing' })] }))
  const { stats, notice } = await signIn('a@example.com', 'x', { useMivax: true })
  expect(stats.completion).toBeNull()
  expect(notice).toContain('MivaX could not sign in (500: Timeout waiting')
})
