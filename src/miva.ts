// Sign-in and data, straight from the browser to Miva's own student API. There is no server of ours in between.
// The password and the token are only held while this runs: neither is stored or sent anywhere else.
import { buildStats, type ApiProgress, type WrappedStats } from './stats'

const API = 'https://sis-be.miva.university'
const TIMEOUT_MS = 30_000
const LMS = 'https://lms.miva.university'
const LMS_TIMEOUT_MS = 10_000

/** An error whose message is fit to show to the student. */
export class SignInError extends Error {}

async function call(path: string, init: RequestInit): Promise<{ status: number; body: any }> {
  try {
    const res = await fetch(API + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'x-origin-portal': 'student', ...init.headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  } catch {
    throw new SignInError('Could not reach Miva. Check your connection and try again.')
  }
}

/**
 * How far the student is through each course, from the course site's mobile app service. It is a bonus: any
 * failure just means no completion card. The form posts are "simple" requests, which need no preflight.
 */
async function courseProgress(email: string, password: string): Promise<ApiProgress[]> {
  const post = async (path: string, form: Record<string, string>): Promise<any> => {
    const res = await fetch(LMS + path, { method: 'POST', body: new URLSearchParams(form), signal: AbortSignal.timeout(LMS_TIMEOUT_MS) })
    return res.json()
  }
  try {
    const { token } = await post('/login/token.php', { username: email, password, service: 'moodle_mobile_app' })
    if (!token) return []
    const ws = (wsfunction: string, args: Record<string, string> = {}) =>
      post('/webservice/rest/server.php', { wstoken: token, moodlewsrestformat: 'json', wsfunction, ...args })
    const { userid } = await ws('core_webservice_get_site_info')
    const courses = await ws('core_enrol_get_users_courses', { userid: String(userid) })
    // Same shape as the course site's own "3 out of 10" rows, as a share of 100.
    return courses.map((c: { progress?: number | null }) => ({ activitydata: `${Math.round(c.progress ?? 0)} out of 100` }))
  } catch {
    return []
  }
}

export async function signIn(email: string, password: string): Promise<WrappedStats> {
  const login = await call('/auth/login', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) })
  if ([400, 401, 403, 404, 422].includes(login.status)) throw new SignInError('That email and password did not work.')
  const token = login.body?.data?.access_token
  if (!token) throw new SignInError('Miva could not sign you in just now. Try again in a little while.')

  const dash = await call('/student/dashboard', { headers: { Authorization: `Bearer ${token}` } })
  if (dash.status !== 200 || !dash.body?.data) {
    throw new SignInError('You are signed in, but Miva did not send your records. Try again in a little while.')
  }
  const stats = buildStats(dash.body.data, await courseProgress(email.trim(), password))
  if (!stats.courses) throw new SignInError('There are no courses on this account yet, so there is nothing to wrap.')
  return stats
}
