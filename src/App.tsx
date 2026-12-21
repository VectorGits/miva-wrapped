import { useState, type FormEvent } from 'react'
import { Loader } from './Loader'
import { SignInError, signIn } from './miva'
import { stopMusic, unlock } from './sound'
import { Story } from './Story'
import { DEMO, type WrappedStats } from './stats'

export interface Loaded {
  stats: WrappedStats
  notice: string | null
}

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
    try {
      onDone(await signIn(String(form.get('email')), String(form.get('password')), { useMivax: true, onStep: setStep }))
    } catch (err) {
      if (!(err instanceof SignInError)) console.error(err)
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
        <p>Your time at Miva, card by card.</p>
        <label>
          School email
          <input name="email" type="email" autoComplete="username" required disabled={busy} />
        </label>
        <label>
          Portal password
          <input name="password" type="password" autoComplete="current-password" required disabled={busy} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? step : 'Show my Wrapped'}</button>
        <button type="button" disabled={busy} onClick={() => {
          unlock()
          onDone({ stats: DEMO, notice: null })
        }}>See a sample first</button>
        <small>
          Made by students, not by Miva. Your records come straight from Miva and nothing is saved here. Your course activity is counted by
          MivaX, a student-run server. A link you share carries your first name and results.
        </small>
      </form>
    </main>
  )
}
