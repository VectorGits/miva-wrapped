import type { Scene } from '../kit'
import { biggestJump, type WrappedStats } from '../stats'
import { cgpa } from './cgpa'
import { completion } from './completion'
import { courses } from './courses'
import { degree } from './degree'
import { breakdown, mostAs } from './grades'
import { bestCourse, toughestCourse } from './highlights'
import { intro } from './intro'
import { persona } from './persona'
import { programme } from './programme'
import { guessCard, reveal } from './semesters'
import { stand } from './stand'
import { summary } from './summary'
import { trend } from './trend'

/** The cards this student gets, in order. Each inner list shares one progress segment. */
export function buildScenes(stats: WrappedStats): Scene[] {
  const slots: Omit<Scene, 'slot'>[][] = [[intro]]
  // A progress segment for the cards that have data; none at all when none of them do.
  const add = (...group: (Omit<Scene, 'slot'> | false)[]) => {
    const cards = group.filter((card) => card !== false)
    if (cards.length) slots.push(cards)
  }
  add(!!stats.programme && programme(stats.programme))
  add(courses(stats))
  add(!!stats.best && bestCourse(stats.best), !!stats.toughest && toughestCourse(stats.toughest))
  if (stats.cgpa > 0) add(stand), add(cgpa(stats))
  if (stats.semesters.length > 1) add(guessCard(stats), reveal(stats))
  add(stats.semesters.length > 2 && !!biggestJump(stats.semesters) && trend(stats.semesters))
  add(!!stats.grades?.length && breakdown(stats.grades), !!stats.mostAs && mostAs(stats.mostAs))
  if (stats.completion !== null) add(completion(stats))
  add(!!stats.units && degree(stats.units))
  add(persona(stats))
  add(summary(stats))
  return slots.flatMap((group, slot) => group.map((scene) => ({ ...scene, slot })))
}
