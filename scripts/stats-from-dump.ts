// Turns a MivaX dump folder into local/me.json, which the dev server shows at /?data=me.
// Usage: npm run stats -- ../scripts/dump-out
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildStats } from '../src/stats.ts'

const dir = process.argv[2]
if (!dir) {
  console.error('Usage: npm run stats -- <dump-folder>')
  process.exit(1)
}
const read = (file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8'))
const stats = buildStats(read('dashboard_raw.json').data, read('lms_progress_table.json'))
mkdirSync('local', { recursive: true })
writeFileSync('local/me.json', JSON.stringify(stats, null, 2))
console.log(`local/me.json written: ${stats.courses} courses, ${stats.semesters.length} graded semesters, completion ${stats.completion}% over ${stats.completionCourses} courses, persona ${stats.persona}`)
