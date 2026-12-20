/** A split-flap counter: one dark card per digit, whose top half falls to show the next number. */

const TOP = '#1E1E1E'
const BOTTOM = '#282828'
/** The longest one flip takes. When numbers come faster than this, each flip hurries to finish. */
const FLIP = 0.22

interface Size {
  w: number
  h: number
}

function Half({ part, k, size: { w, h } }: { part: 'top' | 'bottom'; k: string; size: Size }) {
  const top = part === 'top'
  return (
    <div
      className={'clip ' + k}
      style={{
        left: 0, top: top ? 0 : h / 2, width: w, height: h / 2, background: top ? TOP : BOTTOM,
        borderRadius: top ? '8px 8px 0 0' : '0 0 8px 8px', transformOrigin: top ? '50% 100%' : '50% 0',
      }}
    >
      <div
        style={{
          position: 'absolute', left: 0, top: top ? 0 : -h / 2, width: w, height: h, lineHeight: `${h}px`,
          textAlign: 'center', fontFamily: 'Anton', fontSize: h * 0.82, color: top ? '#B3B3B3' : '#FFFFFF',
        }}
      >
        0
      </div>
    </div>
  )
}

/** A row of digits centred on the card. notch is the colour behind it, showing through the hinges. */
export function FlipCounter({ digits, y, notch, k, size }: { digits: number; y: number; notch: string; k: string; size: Size }) {
  const gap = 18
  const width = digits * size.w + (digits - 1) * gap
  return (
    <div className={'a ' + k} style={{ left: (390 - width) / 2, top: y, width, height: size.h }}>
      {Array.from({ length: digits }, (_, i) => (
        <div key={i} className="digit" style={{ position: 'absolute', left: i * (size.w + gap), top: 0, width: size.w, height: size.h, perspective: 500 }}>
          <Half part="top" k="next-top" size={size} />
          <Half part="bottom" k="last-bottom" size={size} />
          <Half part="top" k="flap-top" size={size} />
          <Half part="bottom" k="flap-bottom" size={size} />
          <div style={{ position: 'absolute', left: 0, top: size.h / 2 - 0.5, width: size.w, height: 1, background: '#000' }} />
          {[-9, size.w - 9].map((x) => (
            <div key={x} style={{ position: 'absolute', left: x, top: size.h / 2 - 9, width: 18, height: 18, borderRadius: 9, background: notch }} />
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * Returns a function that shows the counter as it stands at time t.
 * changes lists when each new number arrives, earliest first. Working from the time alone means any moment can be drawn.
 */
export function flipper(counter: HTMLElement, changes: { at: number; value: number }[]) {
  const cards = [...counter.querySelectorAll<HTMLElement>('.digit')]
  const places = cards.map((card, i) => {
    const power = 10 ** (cards.length - 1 - i)
    // Only the moments when this digit actually turns over.
    const turns: { at: number; from: number; to: number }[] = []
    let shown = 0
    for (const { at, value } of changes) {
      const digit = Math.floor(value / power) % 10
      if (digit !== shown) turns.push({ at, from: shown, to: digit })
      shown = digit
    }
    const [nextTop, lastBottom, flapTop, flapBottom] = ['next-top', 'last-bottom', 'flap-top', 'flap-bottom'].map((k) => card.querySelector<HTMLElement>('.' + k)!)
    return { turns, nextTop, lastBottom, flapTop, flapBottom }
  })
  const write = (half: HTMLElement, digit: number) => {
    half.firstElementChild!.textContent = String(digit)
  }

  return (t: number) => {
    for (const { turns, nextTop, lastBottom, flapTop, flapBottom } of places) {
      let i = -1
      while (i + 1 < turns.length && turns[i + 1].at <= t) i++
      const turn = turns[i] ?? { at: 0, from: 0, to: 0 }
      const length = Math.max(0.05, Math.min(FLIP, (turns[i + 1]?.at ?? Infinity) - turn.at))
      const p = i < 0 ? 1 : Math.min(1, (t - turn.at) / length)
      write(nextTop, turn.to)
      write(lastBottom, p < 1 ? turn.from : turn.to)
      write(flapTop, turn.from)
      write(flapBottom, turn.to)
      // First the old top half falls to edge-on, then the new bottom half swings down into place.
      flapTop.style.display = p < 0.5 ? '' : 'none'
      flapTop.style.transform = `rotateX(${-180 * p}deg)`
      flapBottom.style.display = p >= 0.5 && p < 1 ? '' : 'none'
      flapBottom.style.transform = `rotateX(${180 * (1 - p)}deg)`
      flapTop.style.filter = `brightness(${1 - p})`
      flapBottom.style.filter = `brightness(${0.5 + p / 2})`
    }
  }
}
