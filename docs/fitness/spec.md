# Fitness app design v1: flows, screens and data model

**Status: draft, in progress.** Exported 8 December 2026 from the [design Claude Doc](https://claude.ai/artifact/51cUFGjMfB3vYVK3JAcwS4). The design is still being worked on; this file will be updated when it is approved. Until then the Claude Doc is the latest version.

> **Conflict to resolve.** The "Product shape" and "Data model" sections below assume Uberman runs on Supabase with sign-in. It does not: per `/spec.md` and `/prd.md` (decisions of 2026-10-11), Uberman has no backend and no accounts, and stores everything in `localStorage`. Either the fitness tabs stay local-first like Uberman, or the project adds a backend. See open question 3 and `prd.md` in this folder.

## Summary

V1 is one shared engine with five goal presets, added to Uberman as new tabs, so sleep, training and food live in one daily view. The user picks a goal and a body fat target, the app sets a weekly training plan filtered by equipment and a daily calorie and macro target, then corrects both every 2 weeks from real weight and performance.

**Weight and fat loss is done at the table, muscle and fitness is done at the gym.**

Caveat: lifting and enough protein during a deficit decide whether the weight lost is fat or muscle.

This draft builds on the approved [research](research.md). Every guess is marked **(guess)** and the open questions are at the end. A clickable mockup of the main screens accompanies the Claude Doc.

## Product shape

Recommended: build it inside Uberman, one app and one account, rather than a second app that syncs **(guess, open question 3)**. Uberman already runs on Next.js, Supabase and Vercel with a sign-in that merges local data, so the new tabs reuse its account, schedule and theme. The research needs sleep data to drive training and calories, and one data store makes that a query instead of a sync.

| Tab | What it holds | New or existing |
| --- | --- | --- |
| Today | One time-ordered day on Uberman's light rail: the 10 protocols plus today's workout and today's food target as rows | Extends Uberman's Today |
| Train | This week's plan, the session logger, exercise swaps by equipment | New |
| Eat | Calorie and macro targets, quick logging by meal; recipes in v2, week plan and shopping list in v3 | New |
| Progress | Body fat path to target, weight trend, waist, strength trend, check-ins | New |
| Protocols | Uberman's 10 protocol pages, unchanged | Existing |

The two apps feed each other as the research proposes: the scheduled workout fills protocol 3 (Train early) and hitting protein fills protocol 9 (Food and walking). Poor sleep scores lower the next session's volume and soften the deficit.

## User flows

Onboarding takes about 3 minutes and ends on a plan the user confirms; after that the daily loop runs on its own and the engine corrects it every 2 weeks.

_Diagram in the Claude Doc: core loop · onboarding, daily, weekly, 2-week recalibration._

Uberman's sleep data sets each day's readiness, and logging a workout or hitting protein ticks Uberman's protocols 3 (Train early) and 9 (Food and walking). A goal or equipment change in settings rebuilds the plan from the next week.

## Screens

V1 has 8 onboarding steps and 9 main screens. The mockup covers the ones marked yes.

| # | Screen | Key elements | In mockup |
| --- | --- | --- | --- |
| O1 | Premise | The opening line and caveat, one Start button | Yes |
| O2 | Goal | Five goal cards; optional secondary goal **(guess, open question 2)** | Yes |
| O3 | Body data | Sex, age, height, weight, body fat % or "I don't know" (waist-based estimate) | Yes |
| O4 | Body fat target | Current and target % sliders, target weight, three pace options with weeks and finish date | Yes |
| O5 | Training setup | Equipment (gym, home with kit checklist, bodyweight), days a week 2 to 6, session length, experience | Yes |
| O6 | Health check | Medical conditions, pregnancy, eating disorder history; any yes points to a professional and turns off the deficit | Yes |
| O7 | Day schedule | Wake and bed times, imported from Uberman when signed in | Yes |
| O8 | Your plan | Calories, macros, weekly split, finish date; Confirm | Yes |
| M1 | Today | Light rail with protocols, workout row and food row; readiness chip from sleep | Yes |
| M2 | Week plan | Days with session names, cardio and steps target | Yes |
| M3 | Session logger | Exercise, target sets x reps and RIR, last time, suggested load, log reps and RIR, swap button | Yes |
| M4 | Exercise swap | Same movement pattern, filtered by equipment | No |
| M5 | Eat | Calories and macro rings, meals logged, training-day vs rest-day target | Yes |
| M6 | Progress | Body fat path to target, 7-day weight average, waist, strength trend | Yes |
| M7 | Weekly check-in | Weight, waist, optional body fat reading, same device and time | No |
| M8 | Recalibration | Every 2 weeks: what changed and why (new calories, diet break offer) | No |
| M9 | Settings | Goal, target, equipment, days, units, account | No |

## Engine rules

The goal preset sets the numbers; the structure is shared. Defaults below take the middle of each research range **(guess on the exact defaults)**.

| Goal | Calories vs maintenance | Protein g/kg | Main rep range, RIR | Weekly sets per muscle (beginner, intermediate) | Cardio |
| --- | --- | --- | --- | --- | --- |
| Fat loss | Set by chosen pace (default 0.75% a week) | 2.2 | 8 to 12, RIR 1 to 3 | 8 to 12, 12 to 16 | 2 to 3 sessions, 8,000 to 10,000 steps |
| Hypertrophy | +10% beginner, +5% advanced | 1.8 | 6 to 15, RIR 1 to 2 | 10 to 14, 14 to 18 | 2 easy sessions |
| Strength | +5% | 1.8 | Main lifts 3 to 6 at 75 to 90%, accessories 8 to 12 | 8 to 12, 10 to 14 | 2 easy, 3+ h from heavy lifts |
| Endurance | Maintenance, more carbs on long days | 1.6 | 6 to 12, RIR 2 to 3 | 6 to 8, 8 to 10 | Main work: mostly easy, 1 to 2 interval sessions |
| General health | Maintenance, or -10% if over target | 1.4 | 8 to 15, RIR 2 to 3 | 6 to 10, 8 to 12 | 150+ min a week, 7,000+ steps |

**Calories.** Katch-McArdle when body fat is entered, else Mifflin-St Jeor, times an activity factor from days and steps. Protein first, then fat at 25% of calories, carbs fill the rest. For fat loss the deficit comes from the pace: weekly loss in kg times 7,700 divided by 7.

**Secondary goal.** If chosen, it changes training only, never calories: fat loss plus strength keeps the deficit and swaps the main lifts to the strength rep range **(guess)**.

**Progression.** Double progression: when every set hits the top of the rep range at the target RIR, the next session adds the smallest load step (2.5 kg barbell, 1 to 2 kg dumbbell; bodyweight moves to the next progression).

**Recalibration every 2 weeks.** Compare the 7-day average weight change with the planned pace. Off by more than 25% means calories move by the gap (capped at 150 kcal a step). Every 8 to 12 weeks of deficit, offer a 1 to 2 week diet break at maintenance.

**Readiness from Uberman.** Three or more nights in a row with the sleep protocol unticked, or a 7-day score under 5: hold loads, cut 1 set per exercise, and slow the pace to 0.5% a week until it recovers.

**Guardrails.** Loss capped at 1% a week and gain at 0.5%; calories never below resting energy; strength down 3 sessions in a row raises a flag; any health-check yes turns off deficits and shows a see-a-professional note.

## Data model

Twelve Postgres tables in Uberman's Supabase project, keyed on the same user id, with local-first storage and the same merge rule Uberman uses **(guess, depends on open question 3)**. Uberman's existing day ticks and wake and bed times are read, not copied.

| Table | Main fields | Written when |
| --- | --- | --- |
| profile | user_id, sex, birth_year, height_cm, units, health_flags, activity_level | Onboarding, settings |
| goal | user_id, primary (fat_loss, hypertrophy, strength, endurance, health), secondary, started_on | Onboarding, goal change |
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

Type: Bricolage Grotesque for headings and row titles, IBM Plex Sans for body, IBM Plex Mono for labels and numbers. One narrow column (780 px max), top tab strip with the red underline, 6 px card corners, no shadows. New patterns: macro bars (protein in done-blue, fat and carbs in muted ink), a body fat path chart with the target as a dashed line, and set rows with a big reps stepper for one-handed logging in the gym.

## Assumptions and open questions

Three answers from the owner change the design; the mockup uses the guess in brackets until then.

1. The owner's weight, height, age and body fat measurement method. The mockup uses 85 kg, 180 cm, 35 years, which gives a target of about 76 kg and 15 weeks at 0.75% a week. (Guess: smart scale.)
2. Secondary goal in v1, or one goal only? (Guess: allowed, training only.)
3. One app and account with Uberman, or two apps that sync? (Guess: one app, new tabs inside Uberman.) See the conflict note at the top: Uberman currently has no accounts.

Smaller assumptions, easy to change: units default to metric; food logging in v1 is quick-add by meal (no food database); the exercise library starts with about 60 exercises across 8 patterns; daily weigh-ins are optional and the weekly check-in is the minimum. Nothing is coded or pushed until the design is approved.
