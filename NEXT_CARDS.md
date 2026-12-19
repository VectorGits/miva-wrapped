# Planned cards

All of these were built on 2026-12-19. The one thing still open is the required units per programme
(section 5): fill `REQUIRED_UNITS` in `src/stats.ts`. The notes below are the original plan.

Draft designs are in the Figma file (row below the existing frames), with sample data and Figma keyframe motion (play once, 6 s timeline):

| Frame | Node |
| --- | --- |
| 08a Best course | `63:233` |
| 08b Toughest course | `63:541` |
| 09a Grade breakdown | `63:572` |
| 09b Most A's semester | `63:622` |
| 10 Degree progress (estimated) | `64:224` |
| 11 GPA trend (optional) | `64:434` |
| 12 Programme identity (proposal) | `64:706` |

The frame numbers are labels, not the play order. Their 8-segment progress bars are placeholders: adding cards means more segments.

## 1. Best and worst course
- Data: transcript `semesters[].courses[]` has `score`, `symbol`, `grade_point`, `course_code`, `course_name`.
- Rules to decide: how to break ties on score, whether to skip courses still `ENROLLED` or `AWAITING-RESULT` (leave out ungraded ones; `ABANDONED` too), and how kindly to word the worst one.

## 2. Grade breakdown and the semester with the most A's
- Data: `symbol` on every graded course gives the counts. Group by semester for the A's.
- Rules to decide: which semester wins a tie (the app's usual rule is the most recent), and how to show symbols other than A/B/C (the dumps contain `F`).
- Could share the bar tiles with the semester cards, so it morphs like the others.

## 3. Trend (optional)
- Data: `semesters[].gpa`. The best-semester card already shows this as bars, so only build it if it says something new, such as "your biggest jump was 3.57 to 4.38".

## 4. Programme identity (undecided)
- Data: `programme_name`, `faculty`, `specialization_name` in the dashboard `student` block.
- Could be a title on a card or a footer on the share image. The user is still thinking about it.

## 5. Estimated degree progress
- Data: `course_unit_summary.completed_unit` against the programme's required units.
- Check first: the required-unit figure disagrees within one response. Student 1 shows 127 at the top level and 291 inside `course_unit_summary`; student 2 shows 1 and 261. Work out which is the real requirement, or take it from the programme, before showing a percentage. Label it "estimated".

## Not planned
- Payments, and anything built on quiz scores (not present in the dumps).
- Video watch time (one API request per video, too slow).
