import { track } from './analytics'

const SUPPORT = 'https://forms.gle/sC9e46KgmVzgdtpt8'
const out = { target: '_blank', rel: 'noopener noreferrer' } as const

/** What happens to a student's details, in plain words. Keep this true when the app or MivaX changes. */
export function Privacy() {
  return (
    <main className="privacy">
      <article>
        <a className="back" href="/" onClick={() => track('link-back')}>← Back to sign in</a>
        <h1>Privacy</h1>
        <p className="when">Last updated 21 December 2026</p>

        <p>
          Miva Wrapped is a student project. It is not made by Miva. It signs in as you, reads your results, and turns them into
          cards. This page says exactly where your details go.
        </p>

        <h2>Where your password goes</h2>
        <ul>
          <li><b>To Miva.</b> Your email and password are sent from your browser straight to Miva&rsquo;s student system to sign you in. That is the same sign-in you use on the portal.</li>
          <li><b>To MivaX, for the completion card.</b> Miva&rsquo;s student system does not show how far you are through your courses. That lives on the course site. To read it, your email and password are also sent to MivaX, a separate student-run server.</li>
          <li><b>Nowhere else.</b> Not to a database of ours and not to any other service. This app has no server of its own.</li>
        </ul>

        <h2>What this app keeps</h2>
        <p>
          Nothing about you is saved on a server we run, and your password is never stored. The only thing kept on your device
          is whether you muted the sound. Your results are held in the page while you watch and are gone when you close it.
        </p>

        <h2>What MivaX does</h2>
        <p>
          MivaX is built and run by <a href="https://x.com/marvelly_ng" {...out} onClick={() => track('link-x', { who: 'marvelly', from: 'privacy' })}>@marvelly_ng</a>. This is what it does with a
          sign-in:
        </p>
        <ul>
          <li>It signs in to Miva for you and reads your course list from the course site.</li>
          <li>It does not store your password.</li>
          <li>It keeps a login session on its server so it can read your course list. This app asks it to delete that session as soon as your course list has been read, and it also deletes sessions it finds have expired.</li>
          <li>It logs each request it receives.</li>
        </ul>
        <p>
          If this changes, this page will be updated. Its code is public, so you can check it yourself.
        </p>

        <h2>Your shared link</h2>
        <p>
          When you share a link, your results are packed into the link itself. Anyone who has it can see your first name, CGPA,
          semester GPAs, course codes, best and toughest courses, grade counts, persona, completion percentage, and programme and
          faculty. It never contains your password. Share it only with people you want to see that.
        </p>

        <h2>Visit counts</h2>
        <p>
          We use two counters, Vercel Analytics and Umami. Vercel Analytics counts visits. Umami counts visits and a few
          anonymous actions: sign-in started, finished or failed (with a general reason such as &ldquo;wrong details&rdquo;),
          which card was reached, shares, opening a shared link, and which of this app&rsquo;s links (the developers&rsquo; profiles, the code, the privacy page, the support form) are clicked. Neither sets cookies. Nothing you typed and none of your results are sent, and
          the part of the address after a <code>#</code> or <code>?</code>, where your shared results live, is left out.
          If your browser sends &ldquo;Do Not Track&rdquo;, Umami counts nothing.
        </p>

        <h2>Code you can check</h2>
        <ul>
          <li>MivaX, the course-activity server: <a href="https://github.com/Marvellye/mivax-cred" {...out} onClick={() => track('link-repo', { repo: 'mivax' })}>github.com/Marvellye/mivax-cred</a></li>
          <li>The Miva Wrapped app: <a href="https://github.com/VectorGits/miva-wrapped" {...out} onClick={() => track('link-repo', { repo: 'app' })}>github.com/VectorGits/miva-wrapped</a></li>
        </ul>

        <h2>Who made it</h2>
        <p>
          Miva students <a href="https://x.com/Vect0r_x" {...out} onClick={() => track('link-x', { who: 'vect0r', from: 'privacy' })}>@Vect0r_x</a> (the app) and{' '}
          <a href="https://x.com/marvelly_ng" {...out} onClick={() => track('link-x', { who: 'marvelly', from: 'privacy-credits' })}>@marvelly_ng</a> (MivaX).
        </p>

        <h2>Questions or problems</h2>
        <p>
          <a href={SUPPORT} {...out} onClick={() => track('support-click', { from: 'privacy' })}>Message the developers</a>. Please never include your password in a message.
        </p>
      </article>
    </main>
  )
}
