// Sign-in and data, straight from the browser to Miva's own student API. There is no server of ours in between.
// The password and the token are only held while this runs: neither is stored or sent anywhere else.
import { averageCompletion, buildStats, type ApiProgress, type WrappedStats } from './stats'

const API = 'https://sis-be.miva.university'
const TIMEOUT_MS = 30_000
const LMS = 'https://lms.miva.university'
const LMS_TIMEOUT_MS = 10_000
/** The student-run MivaX server, used only to read course activity. Set VITE_MIVAX_URL to "" to turn it off. */
const MIVAX = ((import.meta.env.VITE_MIVAX_URL as string | undefined) ?? 'https://mivax.marvelly.com.ng').replace(/\/$/, '')
/** Its sign-in opens a browser on the server, so it is slow. */
const MIVAX_LOGIN_MS = 45_000
const MIVAX_COURSES_MS = 30_000

export interface SignInOptions {
  /** Let the MivaX server read course activity when Miva's own course site does not give it. */
  useMivax?: boolean
  /** Called when the wait moves on to a slower step. */
  onStep?: (text: string) => void
}

/** An error whose message is fit to show to the student. */
export class SignInError extends Error {
  /** A fixed label for counting what went wrong, with no detail about the student. */
  constructor(message: string, readonly kind: 'network' | 'wrong-details' | 'miva-error' | 'no-records' | 'no-courses' = 'miva-error') {
    super(message)
  }
}

async function call(path: string, init: RequestInit): Promise<{ status: number; body: any }> {
  try {
    const res = await fetch(API + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-origin-portal': 'student', ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  } catch {
    throw new SignInError('Could not reach Miva. Check your connection and try again.', 'network')
  }
}

/** Rows of course progress, or why there are none. */
interface Progress {
  rows: ApiProgress[]
  why: string
}

/** The seconds since `since`, for the notes in the console (never a password or a token). */
const took = (since: number) => `${((performance.now() - since) / 1000).toFixed(1)}s`

/**
 * How far the student is through each course, from the course site's mobile app service. It is a bonus: any
 * failure just means no completion card. The form posts are "simple" requests, which need no preflight.
 */
async function courseProgress(email: string, password: string): Promise<Progress> {
  const since = performance.now()
  const post = async (path: string, form: Record<string, string>): Promise<any> => {
    const res = await fetch(LMS + path, { method: 'POST', body: new URLSearchParams(form), signal: AbortSignal.timeout(LMS_TIMEOUT_MS) })
    return res.json()
  }
  try {
    const { token, errorcode } = await post('/login/token.php', { username: email, password, service: 'moodle_mobile_app' })
    if (!token) return { rows: [], why: `the course site refused the app sign-in (${errorcode ?? 'no token'}, ${took(since)})` }
    const ws = (wsfunction: string, args: Record<string, string> = {}) =>
      post('/webservice/rest/server.php', { wstoken: token, moodlewsrestformat: 'json', wsfunction, ...args })
    const { userid } = await ws('core_webservice_get_site_info')
    const courses = await ws('core_enrol_get_users_courses', { userid: String(userid) })
    // Same shape as the course site's own "3 out of 10" rows, as a share of 100.
    return { rows: courses.map((c: { progress?: number | null }) => ({ activitydata: `${Math.round(c.progress ?? 0)} out of 100` })), why: '' }
  } catch (e) {
    return { rows: [], why: `the course site could not be reached (${e instanceof Error ? e.name : 'error'}, ${took(since)})` }
  }
}

/**
 * Course activity from MivaX, which signs in to the course site for the student. It gets the password, so it is
 * only used when asked for, and any failure just means no completion card.
 */
async function mivaxProgress(email: string, password: string): Promise<Progress> {
  if (!MIVAX) return { rows: [], why: 'MivaX is switched off' }
  const since = performance.now()
  let step = 'sign-in'
  let session = ''
  try {
    const login = await fetch(`${MIVAX}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(MIVAX_LOGIN_MS),
    })
    const sent = await login.json().catch(() => ({}))
    console.info(`[wrapped] MivaX sign-in ${login.status} after ${took(since)}`)
    if (!login.ok || typeof sent.sessionId !== 'string') {
      return { rows: [], why: `MivaX could not sign in (${login.status}: ${String(sent.error ?? 'no reply').slice(0, 80)}, ${took(since)})` }
    }
    session = sent.sessionId
    step = 'course list'
    const got = performance.now()
    const res = await fetch(`${MIVAX}/courses/${encodeURIComponent(sent.sessionId)}`, { signal: AbortSignal.timeout(MIVAX_COURSES_MS) })
    const body = await res.json().catch(() => ({}))
    console.info(`[wrapped] MivaX course list ${res.status} after ${took(got)}: ${Array.isArray(body.courses) ? body.courses.length : 'no'} courses`)
    if (!res.ok || !Array.isArray(body.courses)) {
      return { rows: [], why: `MivaX could not list the courses (${res.status}: ${String(body.error ?? 'no reply').slice(0, 80)})` }
    }
    return { rows: body.courses.map((c: { activitydata?: string }) => ({ activitydata: c.activitydata })), why: '' }
  } catch (e) {
    const timedOut = e instanceof DOMException && e.name === 'TimeoutError'
    return { rows: [], why: `MivaX ${timedOut ? `took too long on the ${step}` : `could not be reached for the ${step}`} (${took(since)})` }
  } finally {
    // Its login session is only needed for this one read, so ask it to delete the session straight away.
    if (session) void fetch(`${MIVAX}/login/${encodeURIComponent(session)}`, { method: 'DELETE', keepalive: true }).catch(() => {})
  }
}

export async function signIn(email: string, password: string, { useMivax = false, onStep }: SignInOptions = {}): Promise<{ stats: WrappedStats; notice: string | null }> {
  const login = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) })
  if ([400, 401, 403, 404, 422].includes(login.status)) throw new SignInError('That email and password did not work.', 'wrong-details')
  const token = login.body?.data?.access_token
  if (!token) throw new SignInError('Miva could not sign you in just now. Try again in a little while.')

  const who = email.trim()
  // The course site's own check runs while the records come in.
  const direct = courseProgress(who, password)
  const dash = await call('/student/dashboard', { headers: { Authorization: `Bearer ${token}` } })
  if (dash.status !== 200 || !dash.body?.data) {
    throw new SignInError('You are signed in, but Miva did not send your records. Try again in a little while.', 'no-records')
  }
  // Miva's own course site first; the outside server only when that gives nothing usable.
  let progress = await direct
  const reasons = progress.why ? [progress.why] : []
  if (!averageCompletion(progress.rows) && !progress.why) reasons.push('no course has any activity counted yet')
  if (useMivax && !averageCompletion(progress.rows)) {
    onStep?.('Counting your course activity…')
    progress = await mivaxProgress(who, password)
    if (progress.why) reasons.push(progress.why)
    else if (!averageCompletion(progress.rows)) reasons.push(`MivaX found ${progress.rows.length} courses but none with activity counted`)
  }
  const stats = buildStats(dash.body.data, progress.rows)
  if (!stats.courses) throw new SignInError('There are no courses on this account yet, so there is nothing to wrap.', 'no-courses')
  const missing = stats.completion === null
  if (missing) console.info('[wrapped] no completion:', reasons.join('; '))
  return { stats, notice: missing ? `No completion card: ${reasons.at(-1) ?? 'no data'}.` : null }
}
