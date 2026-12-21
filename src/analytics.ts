// Anonymous counts through Umami: event names and a few fixed labels. Never results, names, emails or anything a
// student typed. The script only loads when VITE_UMAMI_ID is set, and never while developing.

type Label = string | number | boolean
declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, Label>) => void }
  }
}

// Events fired before the script has loaded (the first card, a shared link opening) wait here instead of being lost.
const waiting: [string, Record<string, Label> | undefined][] = []

export function startAnalytics() {
  const id = import.meta.env.VITE_UMAMI_ID as string | undefined
  if (!id || import.meta.env.DEV) return
  const script = document.createElement('script')
  script.defer = true
  script.src = (import.meta.env.VITE_UMAMI_SRC as string | undefined) || 'https://cloud.umami.is/script.js'
  script.dataset.websiteId = id
  // A shared link carries a student's results after the "#", and the address could carry anything after the "?".
  script.dataset.excludeHash = 'true'
  script.dataset.excludeSearch = 'true'
  script.dataset.doNotTrack = 'true'
  const domains = import.meta.env.VITE_UMAMI_DOMAINS as string | undefined
  if (domains) script.dataset.domains = domains
  script.onload = () => {
    for (const [name, data] of waiting.splice(0)) track(name, data)
  }
  document.head.append(script)
}

export function track(name: string, data?: Record<string, Label>) {
  try {
    if (window.umami) window.umami.track(name, data)
    else if (waiting.length < 50) waiting.push([name, data])
  } catch {
    // Counting must never get in the way.
  }
}
