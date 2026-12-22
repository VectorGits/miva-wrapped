import { track } from './analytics'
import { Story } from './Story'
import type { WrappedStats } from './stats'

export interface Loaded {
  stats: WrappedStats
  notice: string | null
}

/** Where a student can report a problem. Never ask for a password there. */
const SUPPORT = 'https://forms.gle/sC9e46KgmVzgdtpt8'

/** The closing note, or the story for a shared link or a dev view. */
export function App({ initial }: { initial: Loaded | null }) {
  return initial ? <Story {...initial} /> : <Apology />
}

function Apology() {
  return (
    <main className="signin">
      <div className="card">
        <h1>Miva Wrapped</h1>
        <p>
          Apologies. MivaWrapped asked for your school email and password, and we should not have built it that way.
          Even though the entire process was open and we stated its unofficial status, we shouldn&rsquo;t have gone
          through with it.
        </p>
        <p>
          We tried to provide the wrapped experience without needing your school login details, but it wasn&rsquo;t possible,
          which is why we made the codebase public.
        </p>
        <p>
          Thank you to everyone who was excited about this with us, and we&rsquo;re glad to have been able to provide a
          wrapped experience to some. Keep being stars.
        </p>
        <p className="wrap-line">It&rsquo;s a <span>WRAP</span>.</p>
        <small>
          Made by Miva students <a href="https://x.com/Vect0r_x" target="_blank" rel="noopener noreferrer" onClick={() => track('link-x', { who: 'vect0r', from: 'signin' })}>@Vect0r_x</a> and{' '}
          <a href="https://x.com/marvelly_ng" target="_blank" rel="noopener noreferrer" onClick={() => track('link-x', { who: 'marvelly', from: 'signin' })}>@marvelly_ng</a>.<br />
          <a href="/privacy" onClick={() => track('link-privacy')}>Privacy Policy</a>
        </small>
        <a className="help" href={SUPPORT} target="_blank" rel="noopener noreferrer" onClick={() => track('support-click', { from: 'signin' })}>Questions? Message the developers</a>
      </div>
    </main>
  )
}
