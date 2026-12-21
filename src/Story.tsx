import { gsap } from 'gsap'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { H, TILE_COUNT, W, tileVars, type SceneProps } from './kit'
import { buildScenes } from './scenes'
import { track } from './analytics'
import { captureCard, shareLink } from './share'
import { ShareSheet, Toast, type Shot } from './ShareSheet'
import { armMusic, isMuted, setMuted, sfx, silently, unlock } from './sound'
import type { WrappedStats } from './stats'

const HOLD_MS = 220
const params = new URLSearchParams(location.search)
/** On a phone held upright the card takes the whole screen. */
const fullScreen = () => innerWidth < 600 && innerHeight > innerWidth
/** ?still freezes every card in its final state, for checking against the design. */
const STILL = params.has('still')

/** One showing of a card. n counts up, so going back to a card replays it. */
interface Visit {
  i: number
  n: number
}

if (import.meta.env.DEV) Object.assign(window, { gsap })

export function Story({ stats, notice }: { stats: WrappedStats; notice: string | null }) {
  const scenes = useMemo(() => buildScenes(stats), [stats])
  const slots = scenes[scenes.length - 1].slot + 1
  const start = Math.min(Math.max(Number(params.get('card')) || 0, 0), scenes.length - 1)

  const [now, setNow] = useState<Visit>({ i: start, n: 0 })
  const [prev, setPrev] = useState<Visit | null>(null)
  const [guess, setGuess] = useState<number | null>(null)
  const [mute, setMuteState] = useState(isMuted)
  const [reduced, setReduced] = useState(() => STILL || matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [shot, setShot] = useState<Shot | null>(null)
  const [toast, setToast] = useState(notice)

  const stage = useRef<HTMLDivElement>(null)
  const tilt = useRef<HTMLDivElement>(null)
  const tiles = useRef<HTMLDivElement[]>([])
  const running = useRef<{ tl: gsap.core.Timeline; morph: gsap.core.Timeline; bar: gsap.core.Tween | null } | null>(null)
  const sway = useRef<gsap.core.Timeline | null>(null)
  const paused = useRef(false)
  const scene = scenes[now.i]

  const setPaused = useCallback((value: boolean) => {
    paused.current = value
    const r = running.current
    for (const a of [r?.tl, r?.morph, r?.bar, sway.current]) a?.paused(value)
  }, [])

  const go = useCallback((i: number) => {
    if (i < 0 || i >= scenes.length || i === now.i) return
    setPaused(false)
    setPrev(now)
    setNow({ i, n: now.n + 1 })
    sfx('slide')
  }, [now, scenes.length, setPaused])

  // Which card people reach, and where they stop. Whether this was a shared link is the only other thing sent.
  useEffect(() => {
    track('card', { card: scene.id, link: location.hash.startsWith('#s=') })
  }, [scene.id])

  const goRef = useRef(go)
  goRef.current = go
  const visitRef = useRef(now.n)
  visitRef.current = now.n

  // ---- Build and play the card that just became current ----
  useLayoutEffect(() => {
    const root = stage.current!
    const mine = `[data-visit="${now.n}"]`
    const layers = [...root.querySelectorAll<HTMLElement>(mine)]
    const morph = gsap.timeline()

    // 1. Morph the shared tiles and the colours from wherever they are now.
    if (now.n === 0) {
      gsap.set(root, { backgroundColor: scene.bg, '--bar': scene.fg })
      tiles.current.forEach((el, i) => gsap.set(el, tileVars(scene.tiles[i])))
    } else {
      morph.to(root, { backgroundColor: scene.bg, '--bar': scene.fg, duration: 0.95, ease: 'power2.inOut' }, 0)
      tiles.current.forEach((el, i) => {
        const { opacity, ...box } = tileVars(scene.tiles[i])
        morph.to(el, { ...box, duration: 0.95, ease: 'power3.inOut' }, 0.008 * i)
        // Solid for the whole flight: appear at once, and only fade out on arrival.
        morph.to(el, { opacity, duration: 0.2, ease: 'none' }, opacity ? 0 : 0.7)
      })
      const back = root.querySelectorAll(mine + '[data-layer=back]')
      if (back.length) morph.fromTo(back, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.3)
      const old = root.querySelectorAll(`[data-visit]:not(${mine})`)
      if (old.length) morph.to(old, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 0)
      morph.call(() => setPrev(null), [], 0.25)
    }

    // 2. The card's own sequence.
    const tl = gsap.timeline({ paused: true })
    scene.build({
      $: (selector) => layers.flatMap((l) => [...l.querySelectorAll<HTMLElement>(selector)]),
      tiles: tiles.current,
      tl,
      colors: (bg, fg) => gsap.set(root, { backgroundColor: bg, '--bar': fg }),
    })
    if (reduced) {
      silently(() => {
        morph.progress(1)
        tl.time(scene.rest, false)
      })
    } else {
      tl.play()
    }

    // 3. Progress segments.
    const fills = root.querySelectorAll('.seg i')
    fills.forEach((el, s) => gsap.set(el, { scaleX: s < scene.slot || (STILL && s === scene.slot) ? 1 : 0 }))
    const bar = scene.quiz || STILL
      ? null
      : gsap.to(fills[scene.slot], {
          scaleX: 1, duration: scene.dur, ease: 'none',
          onComplete: () => {
            if (now.i < scenes.length - 1) goRef.current(now.i + 1)
          },
        })

    running.current = { tl, morph, bar }
    return () => {
      tl.kill()
      morph.kill()
      bar?.kill()
    }
    // A visit is built once; changing the motion setting applies from the next card.
  }, [now.n])

  // ---- Fit the fixed 390 x 844 stage to the window ----
  useLayoutEffect(() => {
    const resize = () => {
      const full = fullScreen()
      const margin = innerWidth < 600 ? 0 : 24
      const scale = Math.min((innerHeight - margin) / H, (innerWidth - margin) / W, 1.7)
      // Full screen, the stage is the whole window and the design sits in the middle of it, undistorted:
      // --dx and --dy are what is left over on each side, filled with the card's colour and pattern.
      const width = full ? innerWidth / scale : W
      const height = full ? innerHeight / scale : H
      tilt.current!.style.width = `${width * scale}px`
      tilt.current!.style.height = `${height * scale}px`
      const el = stage.current!
      el.style.width = `${width}px`
      el.style.height = `${height}px`
      el.style.transform = `scale(${scale})`
      el.style.setProperty('--dx', `${(width - W) / 2}px`)
      el.style.setProperty('--dy', `${(height - H) / 2}px`)
      el.style.setProperty('--bleed', String(Math.max(width / W, height / H)))
      el.classList.toggle('full', full)
    }
    resize()
    addEventListener('resize', resize)
    return () => removeEventListener('resize', resize)
  }, [])

  // ---- Idle sway and pointer tilt ----
  useEffect(() => {
    // A card that fills the screen must not swing: it would show the black behind it.
    if (reduced || fullScreen()) return
    const el = tilt.current!
    gsap.set(el, { transformPerspective: 1000 })
    const idle = gsap.timeline({ repeat: -1 })
    idle.to(el, { keyframes: { rotationY: [0, 1.6, -1.6, 0], rotationX: [0, -0.8, 0.8, 0], easeEach: 'sine.inOut' }, duration: 14 })
    sway.current = idle
    let timer = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || paused.current) return
      idle.pause()
      gsap.to(el, {
        rotationY: (e.clientX / innerWidth - 0.5) * 14, rotationX: -(e.clientY / innerHeight - 0.5) * 14,
        duration: 0.6, ease: 'power2.out', overwrite: 'auto',
      })
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        gsap.to(el, {
          rotationX: 0, rotationY: 0, duration: 0.8,
          onComplete: () => {
            if (!paused.current) idle.restart()
          },
        })
      }, 2500)
    }
    addEventListener('pointermove', move)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointermove', move)
      idle.kill()
      sway.current = null
      gsap.killTweensOf(el)
      gsap.set(el, { rotationX: 0, rotationY: 0 })
    }
  }, [reduced])

  // Music from the first slide: now if the viewer already tapped, else on their first tap or key press.
  useEffect(() => armMusic(), [])

  // ---- Taps, holds and keys ----
  const press = useRef<{ timer: number; held: boolean } | null>(null)
  const next = useCallback(() => {
    if (!scene.quiz) go(now.i + 1)
  }, [go, now.i, scene.quiz])

  const down = (e: React.PointerEvent) => {
    unlock()
    if (e.button !== 0 || shot) return
    const p = { held: false, timer: 0 }
    p.timer = window.setTimeout(() => {
      p.held = true
      setPaused(true)
    }, HOLD_MS)
    press.current = p
  }
  const up = (e: React.PointerEvent) => {
    const p = press.current
    press.current = null
    if (!p) return
    clearTimeout(p.timer)
    const wasPaused = paused.current
    if (wasPaused) setPaused(false)
    if (wasPaused || e.type !== 'pointerup') return
    const box = stage.current!.getBoundingClientRect()
    if ((e.clientX - box.left) / box.width < 1 / 3) go(now.i - 1)
    else next()
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (shot) return
      unlock()
      if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') go(now.i - 1)
      else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        setPaused(!paused.current)
      }
    }
    const visibility = () => {
      if (document.hidden) setPaused(true)
      else if (!shot) setPaused(false)
    }
    addEventListener('keydown', key)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [go, next, now.i, setPaused, shot])

  // ---- Share ----
  const share = useCallback(async () => {
    const r = running.current!
    track('share-image', { card: scene.id })
    setPaused(true)
    setShot({ state: 'loading' })
    // Always share the finished card, even when it is tapped halfway through its animation.
    silently(() => {
      r.morph.progress(1)
      if (r.tl.time() < scene.rest || r.tl.time() > (scene.outro ?? Infinity)) r.tl.time(scene.rest, false)
    })
    try {
      const blob = await captureCard(stage.current!)
      setShot({ state: 'ready', url: URL.createObjectURL(blob), file: new File([blob], `miva-wrapped-${scene.id}.png`, { type: 'image/png' }) })
    } catch (e) {
      console.error(e)
      setShot({ state: 'failed' })
    }
  }, [scene, setPaused])

  const closeShare = useCallback(() => {
    if (shot?.state === 'loading') return
    if (shot?.state === 'ready') URL.revokeObjectURL(shot.url)
    setShot(null)
    setPaused(false)
  }, [setPaused, shot])

  const copyLink = useCallback(() => {
    track('share-link')
    void shareLink(stats).then(setToast)
  }, [stats])

  const props: SceneProps = {
    stats, guess, share, copyLink,
    answer: (g) => {
      // The quiz answers after a short animation; the viewer may have gone back by then.
      if (visitRef.current !== now.n) return
      setGuess(g)
      go(now.i + 1)
    },
    restart: () => go(0),
  }
  const visits = prev ? [prev, now] : [now]
  const layer = (v: Visit, name: 'back' | 'front') => {
    const View = name === 'back' ? scenes[v.i].Back : scenes[v.i].Front
    return View ? (
      <div key={`${name}-${v.n}`} className="layer" data-layer={name} data-visit={v.n} inert={v.n !== now.n}>
        <View {...props} />
      </div>
    ) : null
  }
  const segment = (W - 32 - 6 * (slots - 1)) / slots
  const toggleMute = () => {
    unlock()
    setMuted(!mute)
    setMuteState(!mute)
  }

  return (
    <main className="screen">
      <div className="tilt" ref={tilt}>
        <div
          className="stage" ref={stage} data-scene={scene.id}
          onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onContextMenu={(e) => e.preventDefault()}
        >
          <div className="design">
            {visits.map((v) => layer(v, 'back'))}
            <div className="tiles">
              {Array.from({ length: TILE_COUNT }, (_, i) => (
                <div key={i} className="tile" ref={(el) => { if (el) tiles.current[i] = el }} />
              ))}
            </div>
            {visits.map((v) => layer(v, 'front'))}

            <div className="bars" aria-hidden>
              {Array.from({ length: slots }, (_, s) => (
                <div key={s} className={'seg' + (scene.quiz && s === scene.slot ? ' waiting' : '')} style={{ left: 16 + s * (segment + 6), width: segment }}>
                  <i />
                </div>
              ))}
            </div>

            <div data-nocapture="" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
              <button className="ctl" style={{ left: 8 }} aria-label={mute ? 'Turn sound on' : 'Turn sound off'} onClick={toggleMute}>
                <svg viewBox="0 0 24 24">
                  <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
                  <path d={mute ? 'm15.5 9.5 5 5m0-5-5 5' : 'M15 9a4 4 0 0 1 0 6m2.5-8.5a7.5 7.5 0 0 1 0 11'} />
                </svg>
              </button>
              {now.i === 0 && (
                <button className="motion" aria-pressed={reduced} onClick={() => setReduced(!reduced)}>
                  {reduced ? 'Motion is reduced' : 'Reduce motion'}
                </button>
              )}
              {!scene.quiz && now.i < scenes.length - 1 && (
                <button className="ctl" style={{ right: 8 }} aria-label="Share this card" onClick={share}>
                  <svg viewBox="0 0 24 24"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 12v7h14v-7" /></svg>
                </button>
              )}
            </div>
            <div className="mark">{location.host.replace(/^www\./, '')}</div>
          </div>
        </div>
      </div>
      <p className="sr" aria-live="polite">{scene.label}</p>
      {shot && <ShareSheet shot={shot} onClose={closeShare} onCopy={copyLink} />}
      {toast && <Toast key={toast} text={toast} onDone={() => setToast(null)} />}
    </main>
  )
}
