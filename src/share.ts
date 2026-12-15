import { toBlob } from 'html-to-image'
import { H, W } from './kit'
import { encodeStats, type WrappedStats } from './stats'

export const shareUrl = (stats: WrappedStats) => `${location.origin}${location.pathname}#s=${encodeStats(stats)}`

/** The current card as a 1170 x 2532 PNG, without the on-screen controls. */
export async function captureCard(stage: HTMLElement): Promise<Blob> {
  stage.classList.add('capturing')
  try {
    const blob = await toBlob(stage, {
      pixelRatio: 3,
      width: W,
      height: H,
      style: { transform: 'none', borderRadius: '0' },
      filter: (node) => !(node instanceof HTMLElement && node.dataset.nocapture !== undefined),
    })
    if (!blob) throw new Error('The browser returned no image')
    return blob
  } finally {
    stage.classList.remove('capturing')
  }
}

/** For pages without clipboard access, such as a phone opening the dev server over plain http. */
function copyOldWay(text: string): boolean {
  const box = document.createElement('textarea')
  box.value = text
  // An open dialog makes everything outside it unselectable.
  const parent = document.querySelector('dialog[open]') ?? document.body
  parent.append(box)
  box.select()
  const ok = document.execCommand('copy')
  box.remove()
  return ok
}

/** Returns the message to show, or null when the share sheet handled it. */
export async function shareLink(stats: WrappedStats): Promise<string | null> {
  const url = shareUrl(stats)
  if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: 'Miva Wrapped', url })
      return null
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return null
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'Link copied.'
  } catch {
    return copyOldWay(url) ? 'Link copied.' : 'Could not copy the link.'
  }
}
