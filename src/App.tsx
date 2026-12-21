import { useState, type FormEvent } from 'react'
import { track } from './analytics'
import { Loader } from './Loader'
import { SignInError, signIn } from './miva'
import { stopMusic, unlock } from './sound'
import { Story } from './Story'
import type { WrappedStats } from './stats'

export interface Loaded {
  stats: WrappedStats
  notice: string | null
}

/** Where a student can report a problem. Never ask for a password there. */
const SUPPORT = 'https://forms.gle/sC9e46KgmVzgdtpt8'

/** The sign-in screen, then the story. A shared link or a dev view skips the first. */
export function App({ initial }: { initial: Loaded | null }) {
  const [loaded, setLoaded] = useState(initial)
  return loaded ? <Story {...loaded} /> : <SignIn onDone={setLoaded} />
}

function SignIn({ onDone }: { onDone: (loaded: Loaded) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [step, setStep] = useState('Getting your records…')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    // The tap unlocks sound now, but the music itself waits until the first slide arrives.
    unlock(false)
    setBusy(true)
    setError(null)
    setStep('Getting your records…')
    track('signin-start')
    try {
      const done = await signIn(String(form.get('email')), String(form.get('password')), { useMivax: true, onStep: setStep })
      track('signin-ok', { completion: done.stats.completion !== null })
      onDone(done)
    } catch (err) {
      if (!(err instanceof SignInError)) console.error(err)
      track('signin-fail', { reason: err instanceof SignInError ? err.kind : 'other' })
      setError(err instanceof SignInError ? err.message : 'Something went wrong while reading your records.')
      stopMusic()
      setBusy(false)
    }
  }

  return (
    <main className="signin" aria-busy={busy}>
      {busy && <Loader step={step} />}
      <form onSubmit={submit}>
        <h1>Miva Wrapped</h1>
        <p>Your time at Miva, wrapped in cards.</p>
        <label>
          School email
          <input name="email" type="email" autoComplete="username" required disabled={busy} />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required disabled={busy} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? step : 'Show my Wrapped'}</button>
        <small>
          Made by Miva students <a href="https://x.com/Vect0r_x" target="_blank" rel="noopener noreferrer" onClick={() => track('link-x', { who: 'vect0r', from: 'signin' })}>@Vect0r_x</a> and{' '}
          <a href="https://x.com/marvelly_ng" target="_blank" rel="noopener noreferrer" onClick={() => track('link-x', { who: 'marvelly', from: 'signin' })}>@marvelly_ng</a>. Your password is only used to sign
          you in and is never stored.<br />
          <a href="/privacy" onClick={() => track('link-privacy')}>Privacy Policy</a>
        </small>
        <a className="help" href={SUPPORT} target="_blank" rel="noopener noreferrer" onClick={() => track('support-click', { from: 'signin' })}>Something wrong? Message the developers</a>
      </form>
    </main>
  )
}
