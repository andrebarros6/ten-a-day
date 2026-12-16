# Fitness app design v1: flows, screens and data model

**Status: draft, in progress.** Synced 8 December 2026 from the [design Claude Doc](https://claude.ai/artifact/51cUFGjMfB3vYVK3JAcwS4). The design is still being worked on; this file will be updated when it is approved. Until then the Claude Doc is the latest version.


## Summary

V1 is one shared engine with five goal presets, added to Uberman as new tabs, so sleep, training and food live in one daily view. The user picks a goal and a body fat target, the app sets a weekly training plan filtered by equipment and a daily calorie and macro target, then corrects both every 2 weeks from real weight and performance.

**Fat loss is done at the table. Muscle is done at the gym.**

Caveat: lifting and enough protein during a deficit decide whether the weight you lose is fat or muscle.

This draft builds on the approved [research](research.md). Every guess is marked **(guess)** and the open questions are at the end. A clickable mockup of the main screens accompanies the Claude Doc.

## Product shape

Build it inside Uberman as new tabs, one app rather than a second app that syncs **(decided by the owner: local-first for now)**. Uberman runs on Next.js and Vercel with no backend: no accounts, and all data in the browser's `localStorage`. So v1 stays local-first on the same device store, and the new tabs read Uberman's sleep ticks and wake and bed times directly. Sign-in and sync across devices are out of scope for now; v1 focuses on the design and how the app works.

| Tab | What it holds | New or existing |
| --- | --- | --- |
| Today | One time-ordered day on Uberman's light rail: the 10 protocols plus today's workout and today's food target as rows | Extends Uberman's Today |
| Train | This week's plan, the session logger, exercise swaps by equipment | New |
| Eat | Calorie and macro targets, quick logging by meal; recipes in v2, week plan and shopping list in v3 | New |
| Progress | Body fat path to target, weight trend, waist, strength trend, check-ins | New |
| Protocols | Uberman's 10 protocol pages, unchanged | Existing |

The two apps feed each other as the research proposes: the scheduled workout fills protocol 3 (Train early) and reaching the protein target plus one walk after a meal fills protocol 9 (Food and walking). Poor sleep scores lower the next session's volume and soften the deficit.

## User flows

Onboarding takes about 3 minutes and ends on a plan the user confirms; after that the daily loop runs on its own and the engine corrects it every 2 weeks.

_Diagram in the Claude Doc: core loop · onboarding, daily, weekly, 2-week recalibration._

Uberman's sleep data sets each day's readiness, and logging a workout, or reaching protein plus one walk, ticks Uberman's protocols 3 (Train early) and 9 (Food and walking). A goal or equipment change in settings rebuilds the plan from the next week.

## Screens

V1 has 8 onboarding steps and 9 main screens. The mockup covers the ones marked yes.

| # | Screen | Key elements | In mockup |
| --- | --- | --- | --- |
| O1 | Premise | The opening line and caveat, one Start button | Yes |
| O2 | Goal | Five goal cards, pick exactly one | Yes |
| O3 | Body data | Sex, age, height, weight, body fat % or "I don't know" (waist-based estimate) | Yes |
| O4 | Body fat target | Current and target % sliders, target weight, three pace options with weeks and finish date | Yes |
| O5 | Training setup | Equipment (gym, home with kit checklist, bodyweight), days a week 2 to 6, session length, experience | Yes |
| O6 | Health check | Medical conditions, pregnancy, eating disorder history; any yes points to a professional and turns off the deficit | Yes |
| O7 | Day schedule | Wake and bed times, read from Uberman's settings on the same device | Yes |
| O8 | Your plan | Calories, macros, weekly split, finish date; Confirm | Yes |
| M1 | Today | Light rail with protocols, workout row and food row; readiness chip from sleep | Yes |
| M2 | Week plan | Days with session names, cardio and steps target | Yes |
| M3 | Session logger | Exercise, target sets x reps and RIR, last time, suggested load, log reps and RIR, swap button | Yes |
| M4 | Exercise swap | Same movement pattern, filtered by equipment | No |
| M5 | Eat | Calories and macro rings, meals logged, training-day vs rest-day target | Yes |
| M6 | Progress | Body fat path to target, 7-day weight average, waist, strength trend, past 2-week checks | Yes |
| M7 | Weekly check-in | Weight, waist, optional body fat reading, same device and time (built as the weigh-in on Eat) | No |
| M8 | Recalibration | Every 2 weeks: what changed and why (new calories, diet break offer), shown on Eat | No |
| M9 | Settings | Goal, target, equipment, days, units, delete data | No |

## Engine rules

The goal preset sets the numbers; the structure is shared. Defaults below take the middle of each research range. Approved by the owner on 14 December 2026; the Eat screen says they are practical defaults, not exact figures.

| Goal | Calories vs maintenance | Protein g/kg | Main rep range, RIR | Weekly sets per muscle (beginner, intermediate) | Cardio |
| --- | --- | --- | --- | --- | --- |
| Fat loss | Set by chosen pace (default 0.75% a week) | 2.2 | 8 to 12, RIR 1 to 3 | 8 to 12, 12 to 16 | 2 to 3 sessions, 8,000 to 10,000 steps |
| Hypertrophy | +10% beginner, +5% advanced | 1.8 | 6 to 15, RIR 1 to 2 | 10 to 14, 14 to 18 | 2 easy sessions |
| Strength | +5% | 1.8 | Main lifts 3 to 6 at 75 to 90%, accessories 8 to 12 | 8 to 12, 10 to 14 | 2 easy, 3+ h from heavy lifts |
| Endurance | Maintenance, more carbs on long days | 1.6 | 6 to 12, RIR 2 to 3 | 6 to 8, 8 to 10 | Main work: mostly easy, 1 to 2 interval sessions |
| General health | Maintenance, or -10% if over target | 1.4 | 8 to 15, RIR 2 to 3 | 6 to 10, 8 to 12 | 150+ min a week, 7,000+ steps |

**Calories.** Katch-McArdle when body fat is entered, else Mifflin-St Jeor, times an activity factor from days and steps. Protein first, then fat at 25% of calories, carbs fill the rest. For fat loss the deficit comes from the pace: weekly loss in kg times 7,700 divided by 7.

**One goal only** (decided 14 December 2026). A secondary goal may come later; if it does, it changes training only, never calories.

**Progression.** Double progression: when every set hits the top of the rep range at the target RIR, the next session adds the smallest load step (2.5 kg barbell, 1 to 2 kg dumbbell; bodyweight moves to the next progression).

**Recalibration every 2 weeks.** Compare the 7-day average weight change with the planned pace. Off by more than 25% means calories move by the gap (capped at 150 kcal a step, never below resting energy; gaps under 0.1 kg a week are ignored as scale noise). Every 8 to 12 weeks of deficit, offer a 1 to 2 week diet break at maintenance. The change applies automatically, with a message saying what changed and why.

**Body composition in the check** (decided 16 December 2026). On a fat goal (fat loss, general health), weight alone misreads muscle gain as stalled fat loss, so body fat and waist count too:
- With 3 or more weigh-ins a week in both weeks that include a body fat reading or a waist (waist gives an RFM estimate), the change in fat mass (weight x body fat) is compared with the planned pace instead of weight, in a deficit.
- With fewer readings, home body fat is too noisy to steer calories (2 to 4 points with water). Body fat down 1.5 points or more, or waist down 1 cm or more, between the two weekly averages can only stop a calorie cut, never cause a change.
- Scale users enter body fat at each weigh-in; everyone can enter a waist.

**Keep my weight** (decided 16 December 2026). A fifth pace for fat loss, for recomposition: calories at maintenance, protein at 2.2 g/kg, the target is body fat only with no finish date. The check keeps weight steady and a waist or body fat drop stops a cut. The screen says it works best for people new to lifting, returning to it, or with more body fat, and is very slow for lean, trained people.

**Progress** (built 16 December 2026, the fifth tab between Eat and Protocols). It stores nothing; it reads the weigh-ins, the checks and the logged sets:
- Weight, waist and body fat as 7-day averages, with each day's reading as a faint dot.
- Body fat comes from the same source as the plan: the scale reading for scale users, the waist (RFM) for waist users, so the two never mix into one line.
- The body fat path to target assumes all loss is fat at the chosen pace, from the day the current answers were given (a change of answers restarts it, like the check). "Keep my weight" has no path, only the target line.
- Strength is the estimated 1-rep max of the best set each session (Epley, reps over 12 count as 12) for squat, bench, deadlift and overhead press. Plans without them show the most-logged multi-joint moves; bodyweight moves show best reps.
- Hidden when the health check turned off the deficit: then Progress shows training only.

**Readiness from Uberman.** Three or more nights in a row with the sleep protocol unticked, or a 7-day score under 5: hold loads, cut 1 set per exercise, and slow the pace to 0.5% a week until it recovers.

**Guardrails.** Loss capped at 1% a week and gain at 0.5%; calories never below resting energy; strength down 3 sessions in a row raises a flag; any health-check yes (or "prefer not to say") turns off deficits and shows a see-a-professional note; a yes to the eating disorder question also hides all calorie and macro numbers. Activity levels, the waist estimate and the four health-check questions are in research.md, "Nutrition gaps".

## Data model

Twelve record types kept in the browser's `localStorage` next to Uberman's state, using the merge rule Uberman already has. They are shaped as tables so they can move to Postgres unchanged if a backend is added later. Uberman's day ticks and wake and bed times are read, not copied.

| Table | Main fields | Written when |
| --- | --- | --- |
| profile | user_id, sex, birth_year, height_cm, units, health_flags, activity_level | Onboarding, settings |
| goal | user_id, primary (fat_loss, hypertrophy, strength, endurance, health), started_on | Onboarding, goal change |
| body_target | user_id, start_weight_kg, start_bf_pct, target_bf_pct, pace_pct_per_week, target_weight_kg, projected_end | Onboarding, every recalibration |
| training_setup | user_id, equipment (gym, home, bodyweight), home_kit[], days_per_week, session_min, experience | Onboarding, settings |
| exercise | id, name, pattern, equipment[], muscles[], progression_next_id, cues | Seed data |
| plan_week | user_id, week_start, split, sessions (day, template, cardio) | Weekly, from the engine |
| session_log | id, user_id, date, template, readiness (green, amber, red), notes | When a workout starts |
| set_log | session_id, exercise_id, set_no, load_kg, reps, rir | Each set logged |
| nutrition_target | user_id, valid_from, kcal, protein_g, fat_g, carbs_g, day_type (training, rest), reason | Onboarding, recalibration |
| food_log | user_id, date, meal, kcal, protein_g, fat_g, carbs_g, source (quick add, recipe in v2) | Each meal |
| measurement | user_id, date, weight_kg, waist_cm, bf_pct, bf_device | Daily weight, weekly check-in |
| recalibration | user_id, date, planned_rate, actual_rate, kcal_change, diet_break, message | Every 2 weeks |

V2 adds recipe and recipe_ingredient; v3 adds meal_plan and shopping_list, built from those.

## Visual design

The new tabs reuse Uberman's tokens and type exactly, taken from its source (`src/app/globals.css`), so the two read as one app.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| ink | #0d1b3d | #e8eefb | Text, primary buttons |
| accent | #c8201a | #ff6b5e | Current tab, links, focus, deficit |
| accent-soft | #fff0b0 | #3a3212 | "Now" chips, highlights |
| done | #0b5cc4 | #5aa0ff | Ticks, logged sets, protein met |
| bg, surface, line | #f2f5fb, #ffffff, #d2dae9 | #0a1226, #111c36, #24345a | Page, cards, rules |
| dawn to night rail | #f0a24f, #86c3e8, #d4728a, #2a2e6e | same, night #4a50b0 | Today's time rail |

Type: Bricolage Grotesque for headings and row titles, IBM Plex Sans for body, IBM Plex Mono for labels and numbers. One narrow column (780 px max), the four-section bar (Today, Train, Eat, Protocols) decided on 14 December 2026 (see `/spec.md`), 6 px card corners, no shadows. New patterns: macro bars (protein in done-blue, fat and carbs in muted ink), a body fat path chart with the target as a dashed line, and set rows with a big reps stepper for one-handed logging in the gym.

## Assumptions and open questions

Two answers from the owner change the design; the mockup uses the guess in brackets until then.

1. Closed 14 December 2026: the worked example is made up, not the owner's numbers. A 92 kg man, 183 cm, 38 years, going from 26% to 16% body fat, gives a target of about 81 kg and 17 weeks at 0.75% a week. (Assumed measurement: smart scale.)
2. Closed 14 December 2026: one goal only in v1.

Decided on 8 December 2026: the app lives inside Uberman as new tabs, local-first with no accounts or backend for now.

Smaller assumptions, easy to change: units default to metric; food logging in v1 is quick-add by meal (no food database); the exercise library starts with about 60 exercises across 8 patterns; daily weigh-ins are optional and the weekly check-in is the minimum. Nothing is coded or pushed until the design is approved.
