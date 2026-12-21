/** A marker's handwriting, drawn as pen strokes so it can be written out on screen. */

export const INK = '#D7261E'

/** Each mark's width and path, in a box 100 high. Small letters sit on a baseline at 70. */
const MARKS: Record<string, [number, string]> = {
  '0': [60, 'M32 4C12 4 5 28 5 52C5 78 14 97 30 96C48 95 55 72 55 48C55 22 48 5 28 6'],
  '1': [48, 'M14 24C24 18 32 11 37 4C35 36 33 66 32 97'],
  '2': [60, 'M8 24C14 2 52 0 52 26C52 48 24 70 6 95C22 90 40 92 56 93'],
  '3': [60, 'M9 14C24 -2 52 4 49 26C47 42 32 48 22 49C40 46 56 58 53 74C49 98 18 102 6 86'],
  '4': [60, 'M40 5C28 28 14 50 4 66C22 65 40 63 58 62M43 34C42 56 41 76 40 97'],
  '5': [60, 'M50 8C38 8 24 9 15 8C13 22 11 34 10 46C26 34 55 40 54 68C53 94 20 103 6 88'],
  '6': [60, 'M47 7C24 18 8 44 8 68C8 90 22 97 33 96C48 95 55 82 53 70C50 50 22 48 10 66'],
  '7': [60, 'M6 10C22 7 40 8 55 7C42 34 30 62 23 97'],
  '8': [60, 'M31 48C10 40 10 5 31 5C52 5 52 40 31 48C6 58 4 96 30 96C56 96 56 58 31 48'],
  '9': [60, 'M51 30C48 4 10 2 9 30C8 54 40 58 51 30C52 52 46 76 34 97'],
  '/': [46, 'M40 4C32 36 20 66 10 98'],
  ' ': [18, ''],
  a: [34, 'M28 45C18 32 3 48 5 61C8 78 26 68 29 40C27 56 27 70 33 68'],
  b: [34, 'M6 6C6 30 5 52 6 70C10 40 32 30 32 52C32 72 12 74 6 66'],
  c: [28, 'M24 46C14 36 4 46 5 57C6 72 20 74 26 64'],
  h: [32, 'M6 4C6 30 5 52 6 70M6 52C9 40 27 36 27 52C27 62 27 66 30 69'],
  i: [14, 'M7 40C7 52 6 62 8 69M7 21L7.5 24'],
  l: [20, 'M9 4C8 26 7 50 9 66C10 70 14 70 17 66'],
  n: [32, 'M6 40C6 52 5 62 6 70M6 52C9 40 27 36 27 52C27 62 27 66 30 69'],
  r: [24, 'M6 40C6 52 5 62 6 70M7 54C10 42 18 38 24 41'],
  d: [36, 'M27 46C18 32 4 46 5 60C7 76 24 70 28 52M29 5C28 30 27 56 28 66C29 71 32 70 34 67'],
  e: [30, 'M5 55C14 57 27 52 25 44C22 34 5 40 5 55C5 72 20 74 28 64'],
  o: [32, 'M18 39C6 40 2 70 15 70C28 71 34 40 18 39'],
  p: [34, 'M7 40C7 60 6 82 5 100M7 52C10 34 32 34 31 52C30 72 12 72 7 62'],
  s: [28, 'M24 43C18 35 5 39 8 48C11 56 26 55 24 64C22 73 8 72 4 66'],
  t: [24, 'M12 14C11 36 10 58 14 66C17 71 21 68 23 64M3 36C9 35 16 35 22 34'],
  u: [34, 'M5 40C4 58 6 70 15 70C23 70 28 58 28 40C28 54 27 66 32 70'],
  y: [32, 'M5 40C4 54 8 68 17 68C24 68 28 52 29 40C28 66 24 98 10 98C4 97 4 92 6 89'],
}
const SPACING = 8

/** One pen line. It starts unwritten; writing it means running its dash offset down to 0. */
export function Stroke({ d, width, k }: { d: string; width: number; k: string }) {
  return (
    <path
      className={k} d={d} pathLength={1} fill="none" stroke={INK} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"
      style={{ strokeDasharray: '1 2', strokeDashoffset: 1.01 }}
    />
  )
}

/** Writes text centred on x, its box starting at y, `height` tall with a pen `pen` pixels wide. */
export function Writing({ text, x, y, height, pen, k }: { text: string; x: number; y: number; height: number; pen: number; k: string }) {
  const marks = [...text].map((c) => MARKS[c] ?? MARKS[' '])
  const scale = height / 100
  const width = marks.reduce((sum, [w]) => sum + w + SPACING, -SPACING)
  let at = 0
  return (
    <g transform={`translate(${x - (width * scale) / 2} ${y}) scale(${scale})`}>
      {marks.map(([w, d], i) => {
        const left = at
        at += w + SPACING
        return d && <g key={i} transform={`translate(${left} 0)`}><Stroke d={d} width={pen / scale} k={k} /></g>
      })}
    </g>
  )
}
