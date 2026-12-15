import { useEffect, useRef } from 'react'

export type Shot = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; url: string; file: File }

export function ShareSheet({ shot, onClose, onCopy }: { shot: Shot; onClose: () => void; onCopy: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current!.showModal(), [])
  const canShare = shot.state === 'ready' && !!navigator.canShare?.({ files: [shot.file] })

  return (
    <dialog
      ref={dialog} className="sheet" aria-label="Share this card"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose()
      }}
    >
      <div className="preview">
        {shot.state === 'loading' && <span>Making your image…</span>}
        {shot.state === 'failed' && <span>The image could not be made. You can still copy the link.</span>}
        {shot.state === 'ready' && <img src={shot.url} alt="Your card" />}
      </div>
      <div className="actions">
        {shot.state === 'ready' && canShare && (
          <button className="primary" onClick={() => navigator.share({ files: [shot.file] }).catch(() => {})}>Share</button>
        )}
        {shot.state === 'ready' && <a className={canShare ? '' : 'primary'} href={shot.url} download={shot.file.name}>Save image</a>}
        <button onClick={onCopy}>Copy link</button>
        <button onClick={onClose} disabled={shot.state === 'loading'}>Close</button>
      </div>
    </dialog>
  )
}

/** A popover, so it also shows on top of the share dialog. */
export function Toast({ text, onDone }: { text: string; onDone: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    el.current!.showPopover()
    const timer = setTimeout(onDone, 2600)
    return () => clearTimeout(timer)
  }, [])
  return <div ref={el} popover="manual" className="toast" role="status">{text}</div>
}
