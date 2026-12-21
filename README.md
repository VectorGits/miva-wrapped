# miva-wrapped

A student's time at Miva as a tap-through story: up to sixteen cards that morph into each other.
Vite, React and GSAP. Fixed 390 x 844 stage, scaled to the window.

## Run

    npm install
    npm run dev       # sample student
    npm test
    npm run build     # static site in dist/

| URL | Shows |
| --- | --- |
| `/` | sign-in, then your own story (or the sample) |
| `/?data=me` | `local/me.json` (dev server only, never bundled) |
| `/#s=...` | a shared link; the stats are in the link itself |
| `/?card=3&still` | one card, frozen in its final state, for comparing with Figma |

## Signing in

`src/miva.ts` calls Miva's student API (`sis-be.miva.university`) from the browser: sign in, then read the dashboard.
There is no server of our own, and the app stores no password or records. Course completion is not in that API, so it
is read from the course site's mobile app service (`lms.miva.university`) and, when that gives nothing, from MivaX
([Marvellye/mivax-cred](https://github.com/Marvellye/mivax-cred)), a separate student-run server that also receives the
sign-in to read the course list. The app asks MivaX to delete its login session right after. If both fail, the
completion card is left out. What each service sees and keeps is written up on the site's `/privacy` page, which
lives in `src/Privacy.tsx`: keep it in step with this code.

To fill `local/me.json` from a MivaX dump folder: `npm run stats -- ../scripts/dump-out`.
`local/` is ignored by git because it holds real student records.

## How it fits together

- `src/Story.tsx`: the player. Morphing, progress, tap/hold/keys, tilt, share.
- `src/scenes/`: one file per card. Each gives its colours, its 19 tiles, its markup and its GSAP timeline.
- `src/kit.tsx`: easing curves and shared pieces.
- `src/stats.ts`: the data shape, the MivaX conversion, persona and degree rules, share links.
- `src/sound.ts`: sound effects, made in the browser, plus the background music player. Music tracks go in `src/music/` (see the README there); with none, there is no music.

**Morphing.** Every card describes the same 19 tiles. On a change the player tweens each tile from where it is
to where the next card wants it, so the floor of one card becomes the decimal point and confetti of the next.

**Adding a card.** Write a scene in `src/scenes/` and add it to the list in `src/scenes/index.ts`.
`rest` is the time at which everything is in place; reduced motion and share images jump there.

Cards without data are left out: no CGPA, fewer than two graded semesters, no rise between semesters,
no finished courses, or no LMS activity.

The degree progress card also needs the programme's required units in `REQUIRED_UNITS` (`src/stats.ts`).
It is empty for now, so only the sample student sees that card.

## Fonts

All from Fontsource (open licences), except Styro, Chorus and Broadway, which are only used as outlined shapes.

## Analytics

Visits and a few anonymous events (sign-in started, succeeded or failed with a fixed reason, which card was reached, shares) are counted with Umami. Nothing about a student is sent: no names, results or emails. Set `VITE_UMAMI_ID` in Vercel to turn it on; see `.env.example`.
