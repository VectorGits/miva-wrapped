import phrase from '../assets/phrase.svg'
import { OUT, TILE_COUNT, dot, type Scene, type Tile } from '../kit'

const BG = '#4D1418'
const PINK = '#F6B2C1'
/** Top and height of each "MIVA WRAPPED •" row, from Figma. */
const ROWS = [[0, 150], [153, 112], [268, 178], [449, 124], [576, 160], [739, 105]]
const width = (h: number) => (1381 * h) / 200

// The last six tiles sit behind the rows as invisible slabs. They turn solid as they fly into the next card.
const tiles: Tile[] = Array.from({ length: TILE_COUNT }, (_, i) => {
  const row = ROWS[i - (TILE_COUNT - ROWS.length)]
  return row ? { x: 0, y: row[0], w: 390, h: row[1], c: PINK, o: 0 } : dot(40 + (i * 97) % 320, ROWS[i % 6][0] + ROWS[i % 6][1] / 2, PINK)
})

export const intro: Omit<Scene, 'slot'> = {
  id: 'intro', dur: 6, rest: 1.2, bg: BG, fg: PINK, label: 'Miva Wrapped', tiles,
  Front: () => (
    <>
      {ROWS.map(([y, h], i) => (
        <div key={i} className="a row" style={{ top: y, height: h, width: width(h) * 2 }}>
          {[0, 1].map((n) => (
            <img key={n} src={phrase} alt="" style={{ left: n * width(h), height: (h * 201) / 200, width: width(h) }} />
          ))}
        </div>
      ))}
    </>
  ),
  build({ $, tl }) {
    const rows = $('.row')
    tl.fromTo(rows, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.6, ease: OUT, stagger: 0.08 }, 0.1)
    // The entrance plays once; only the slide loops.
    rows.forEach((row, i) => {
      const w = width(ROWS[i][1])
      tl.fromTo(row, { x: i % 2 ? -w : 0 }, { x: i % 2 ? 0 : -w, duration: 12, ease: 'none', repeat: -1 }, 1.2)
    })
  },
}
