import '@fontsource/anton/latin-400.css'
import '@fontsource/big-shoulders-display/latin-900'
import '@fontsource/fredoka/latin-700'
import '@fontsource/chokokutai/latin-400.css'
import '@fontsource/shrikhand/latin-400.css'
import '@fontsource/anta/latin-400.css'
import '@fontsource/bagel-fat-one/latin-400.css'
import '@fontsource/alegreya-sans/latin-900.css'
import '@fontsource/familjen-grotesk/latin-700.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import './style.css'
import { inject } from '@vercel/analytics'
import { createRoot } from 'react-dom/client'
import { startAnalytics, track } from './analytics'
import { App, type Loaded } from './App'
import { Privacy } from './Privacy'
import { DEMO, decodeStats } from './stats'

// Counts visits on Vercel (it does nothing while developing). A shared link carries a student's results after the
// "#", and the address could carry anything after the "?", so only the page itself is sent.
inject({ beforeSend: (event) => ({ ...event, url: event.url.split(/[#?]/)[0] }) })
// Anonymous counts of a few actions through Umami, once VITE_UMAMI_ID is set (see analytics.ts).
startAnalytics()

/** What to play at once, or null to ask the student to sign in. */
async function load(): Promise<Loaded | null> {
  const link = /^#s=(.+)$/.exec(location.hash)
  if (link) {
    const stats = decodeStats(link[1])
    if (stats) track('link-open')
    return stats ? { stats, notice: null } : { stats: DEMO, notice: 'That link is broken. Showing a sample.' }
  }
  // Real student data is only ever read by the dev server, never bundled.
  const params = new URLSearchParams(location.search)
  if (import.meta.env.DEV && params.get('data') === 'me') {
    const res = await fetch('/local/me.json')
    if (res.ok) return { stats: await res.json(), notice: null }
  }
  // ?card and ?still are for checking cards against the design, with the sample student.
  return params.has('card') || params.has('still') ? { stats: DEMO, notice: null } : null
}

// Cards measure their text while building, so the fonts have to be there first.
const fonts = Promise.all([
  '16px Anton', "900 16px 'Big Shoulders Display'", '700 16px Fredoka', '16px Chokokutai', '16px Shrikhand', '16px Anta', "16px 'Bagel Fat One'", "900 16px 'Alegreya Sans'",
  "700 16px 'Familjen Grotesk'", "700 16px 'Instrument Sans Variable'", "800 16px 'Bricolage Grotesque Variable'",
].map((f) => document.fonts.load(f)))
const giveUp = new Promise((done) => setTimeout(done, 4000))

void Promise.all([load(), Promise.race([fonts, giveUp])]).then(([data]) => {
  addEventListener('hashchange', () => location.reload())
  createRoot(document.getElementById('root')!).render(location.pathname === '/privacy' ? <Privacy /> : <App initial={data} />)
})
