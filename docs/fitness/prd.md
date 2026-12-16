# Uberman Fitness: PRD

**Status: draft, 8 December 2026.** Scope, behaviour rules and acceptance checks for the training and nutrition part of Uberman. Drafted from the approved [research](research.md) and the owner's scope answers. How it looks and how the data is laid out are in [spec.md](spec.md), which is still in progress. Where this file and the spec differ, raise it; neither wins by default until the design is approved. Decided so far: the app lives inside Uberman as new tabs, local-first.

## Opening principle

**Fat loss is done at the table. Muscle is done at the gym.**

Caveat: lifting and enough protein during a deficit decide whether the weight you lose is fat or muscle.

This line opens onboarding and the About page. Keep it word for word.

## Product

- **User:** someone already using Uberman, or new to it, who wants a training plan and a food target that match one goal, without designing a program themselves.
- **Core loop:** pick a goal and a body fat target once; each day see today's workout and food target next to the ten protocols; log sets and meals; every 2 weeks the app corrects calories and training from real weight and performance.
- **Relationship to Uberman:** one daily view. Uberman's sleep data sets training readiness; logging a workout ticks "Train early" and reaching the protein target plus one walk after a meal ticks "Eat for steady energy, walk after meals" (decided 14 December 2026; the same rule as the habits-only Eat view).
- **Honesty rule (carried over from Uberman):** every rule that rests on weak evidence or a practical guess says so in the app. Body fat readings are shown as estimates and trends, never as exact numbers.

## Scope

### Version 1 (build this)

1. **Goal selector** on the start screen: fat loss, hypertrophy, strength, endurance, general health. Exactly one goal (decided 14 December 2026: no secondary goal in v1).
2. **Body fat target picker:** current body fat % (or "I don't know" with a waist-based estimate) and target %. Shows target weight, weeks needed at 0.5%, 0.75% and 1% a week, and a finish date. The user picks a pace, or "Keep my weight" (recomposition at maintenance, no finish date).
3. **Equipment setting:** gym, home (with a kit checklist: dumbbells, bands, bench, pull-up bar) or bodyweight. Every exercise shown is filtered by this setting.
4. **Weekly training plan** from one shared engine with five goal presets, for 2 to 6 days a week (see Behaviour rules).
5. **Session logger:** target sets, reps and reps in reserve (RIR); last time's numbers; a suggested load; a swap to another exercise of the same pattern that fits the equipment.
6. **Nutrition v1: calories and macros.** A daily calorie, protein, fat and carb target, with training-day and rest-day variants for strength and endurance. Quick-add logging by meal; no food database.
7. **Progress:** 7-day average weight, waist, optional body fat reading, body fat path to target, strength trend per main lift.
8. **Recalibration every 2 weeks** with a short message saying what changed and why.
9. **Health check in onboarding:** medical conditions, pregnancy, eating disorder history.
10. **Uberman link:** reuse wake and bed times; read sleep ticks and the 7-day score; write ticks for "Train early" and the food protocol.

### Later (do not build yet, but do not block)

- **Nutrition v2:** recipes scaled to hit the day's macros, filtered by diet preference (vegetarian, low-carb and so on, treated as preferences, not goals).
- **Nutrition v3:** a weekly meal plan built from v2 recipes, plus a merged shopping list.
- Lengthened-partial reps and other weak-evidence methods as options, not defaults.
- **A database for all user data, when Uberman becomes an installable app** (owner's decision, 14 December 2026). It brings sign-in and sync across devices, and it removes the main risk of local-first storage: browsers can delete local storage, and Safari does so after 7 days without a visit unless the site is on the home screen. Until then there is no backup or export. The data shapes allow adding the database without changing the UI. Account deletion must remove every stored record when it ships.

### Out of scope

- Supplements, cold exposure and medication.
- Medical advice. The "not medical advice" note from Uberman covers these tabs too.

## Behaviour rules

### Training engine

- Each muscle is trained about 2 times a week.
- Weekly hard sets per muscle by experience: beginner 8 to 12, intermediate 12 to 18, adjusted by goal (spec table "Engine rules").
- Sets end 1 to 3 reps short of failure by default. Strength main lifts work at 75 to 90% of 1-rep max (about 2 to 6 reps).
- Endurance: about 75 to 80% of cardio sessions easy, 1 to 2 interval sessions, 2 heavy lifting sessions.
- General health: at least 150 minutes of moderate cardio and 2 full-body strength sessions a week.
- Hard cardio and heavy lifting for the strength goal are scheduled at least 3 hours apart.
- Equipment changes the exercises, never the week's structure.

### Progression

- Double progression: when every set hits the top of the rep range at the target RIR, the next session adds the smallest load step (2.5 kg barbell, 1 to 2 kg dumbbell). Bodyweight moves go to the next harder progression.

### Calories and macros

- Resting energy: Katch-McArdle when body fat % is entered, otherwise Mifflin-St Jeor. Multiply by an activity factor from training days and steps.
- Protein is set first (g/kg by goal), then fat, then carbs fill the rest.
- Fat loss deficit comes from the chosen pace: weekly loss in kg × 7,700 ÷ 7 kcal a day.

### Body fat target

- Target weight = current weight × (1 − current BF) ÷ (1 − target BF), assuming lean mass is kept.
- Weeks = ln(target weight ÷ current weight) ÷ ln(1 − weekly rate).
- The finish date adds a diet break buffer when breaks are on.

### Recalibration (every 2 weeks)

- Compare the 7-day average weight change with the planned pace. If it is off by more than 25%, move calories by the gap, at most 150 kcal per step.
- On a fat goal with 3 or more weigh-ins a week that include body fat or waist, compare fat mass instead of weight in a deficit. With fewer, a body fat drop of 1.5 points or a waist drop of 1 cm only stops a cut.
- After 8 to 12 weeks in a deficit, offer a 1 to 2 week diet break at maintenance.

### Readiness from Uberman

- Three or more nights in a row with the sleep protocol unticked, or a 7-day score under 5: hold loads, cut 1 set per exercise, and slow fat loss pace to 0.5% a week until it recovers.

### Guardrails

- Loss is capped at 1% of body weight a week and gain at 0.5%.
- Calories never go below resting energy.
- Strength down 3 sessions in a row raises a flag suggesting a smaller deficit or more sleep.
- Any yes in the health check, or "prefer not to say", turns off deficits and shows a note to see a professional. A yes to the eating disorder question also hides all calorie and macro numbers; the Eat tab shows only the protein-and-plants habit.

## Data

**Decided 2026-12-08: local-first.** Like Uberman today (see `/prd.md`, decisions of 2026-10-11), the fitness tabs have no backend and no accounts. Everything is stored in the browser's `localStorage`, one key per area next to Uberman's own `tenaday.v1`: workouts in `tenaday.train.v1` (already shipped), nutrition in `tenaday.food.v1` and body data and targets in `tenaday.body.v1` (decided 14 December 2026, replacing the earlier `tenaday.fitness.*` prefix so saved workouts never need moving). Each uses Uberman's existing merge rule for changes made in another tab.

- Read Uberman's wake and bed times, sleep ticks and 7-day score from its existing keys; do not copy them.
- Write the "Train early" and food protocol ticks through Uberman's own tick store, so both views stay in step.
- The record types in `spec.md` are shaped as tables so they can move to a backend unchanged if one is added later.
- The Privacy page's delete control also deletes the fitness data.

## Open items

1. Closed 14 December 2026: the docs and tests use a made-up worked example (92 kg man, 26% to 16% body fat), not the owner's numbers.
2. Closed 14 December 2026: one goal only in v1. A secondary goal can be added later; it would change training only, never calories.
3. Closed 14 December 2026: the default numbers per goal (the middle of each research range, in the spec's "Engine rules" table) are approved. The app says on the Eat screen that they are practical defaults from the middle of the research ranges, not exact figures.
4. Closed 14 December 2026: activity levels, the waist-based body fat estimate and the health check are researched and approved in [research.md](research.md), "Nutrition gaps".

## Acceptance checks

- Onboarding opens with the opening principle and caveat, word for word.
- Each of the five goals produces a different week; switching equipment from gym to bodyweight changes exercises but not the number or type of sessions.
- A 92 kg user at 26% body fat targeting 16% sees a target weight of about 81 kg and about 25, 17 and 13 weeks at 0.5%, 0.75% and 1% a week.
- Calories never fall below resting energy, and the planned loss rate never exceeds 1% a week.
- Logging every set at the top of the rep range at target RIR raises the next session's suggested load by one step.
- A 2-week weight trend 30% slower than planned changes calories by no more than 150 kcal.
- Weight 0.1 kg down in 2 weeks with the waist 1.5 cm down keeps calories the same on a fat-loss plan.
- Three unticked sleep nights in a row show reduced sets and a slower pace on the next plan.
- Any health-check yes, or "prefer not to say", turns off the deficit and shows the professional note.
- A yes to the eating disorder question shows no calorie or macro numbers anywhere.
- Logging a workout ticks "Train early" in Uberman for that day.
- Reaching the protein target alone does not tick the food protocol; adding one walk after a meal does.
- All fitness data stays on the device: no network requests carry it, and deleting data on the Privacy page removes `tenaday.train.v1`, `tenaday.food.v1` and `tenaday.body.v1`.
- No horizontal scroll at 360 px; all text readable in both themes.
- Unit tests cover the calorie, macro, body fat timeline, progression and recalibration functions.
