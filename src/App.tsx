import { useState, type FormEvent } from 'react'
import { SignInError, signIn } from './miva'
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

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)
    try {
      onDone({ stats: await signIn(String(form.get('email')), String(form.get('password'))), notice: null })
    } catch (err) {
      if (!(err instanceof SignInError)) console.error(err)
      setError(err instanceof SignInError ? err.message : 'Something went wrong while reading your records.')
      setBusy(false)
    }
  }

  return (
    <main className="signin">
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
        <button className="primary" disabled={busy}>{busy ? 'Getting your records…' : 'Show my Wrapped'}</button>
        <button type="button" disabled={busy} onClick={() => onDone({ stats: DEMO, notice: null })}>See a sample first</button>
        <small>
          Made by students, not by Miva. Your password goes straight to Miva's server and is not saved. A link you share
          carries your first name and results.
        </small>
      </form>
    </main>
  )
}
