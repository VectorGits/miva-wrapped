import type { Scene } from '../kit'
import type { WrappedStats } from '../stats'
import { cgpa } from './cgpa'
import { completion } from './completion'
import { courses } from './courses'
import { intro } from './intro'
import { persona } from './persona'
import { guessCard, reveal } from './semesters'
import { stand } from './stand'
import { summary } from './summary'

/** The cards this student gets, in order. Each inner list shares one progress segment. */
export function buildScenes(stats: WrappedStats): Scene[] {
  const slots: Omit<Scene, 'slot'>[][] = [[intro], [courses(stats)]]
  if (stats.cgpa > 0) slots.push([stand], [cgpa(stats)])
  if (stats.semesters.length > 1) slots.push([guessCard(stats), reveal(stats)])
  if (stats.completion !== null) slots.push([completion(stats)])
  slots.push([persona(stats)], [summary(stats)])
  return slots.flatMap((group, slot) => group.map((scene) => ({ ...scene, slot })))
}
