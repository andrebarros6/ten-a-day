# Fitness app research: training and nutrition by goal

Exported 8 December 2026 from the [research Claude Doc](https://claude.ai/artifact/JgzAedGSPF7Tyj3S2ppcQb), which was approved on that date. If the two differ, update this file from the doc.

## Opening principle

**Fat loss is done at the table. Muscle is done at the gym.**

Caveat: lifting and enough protein during a deficit decide whether the weight you lose is fat or muscle. Without them, a large share of the loss can be muscle ([Sardeli et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5946208); [Nedeltcheva et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2951287)).

## Summary

One training engine can serve all five goals: the evidence points to the same core (each muscle twice a week, 10 to 20 hard sets, 1 to 3 reps short of failure), with the goal changing load, cardio dose and calories.

- **Fat loss:** a 0.5 to 1% weekly loss, lifting to keep muscle, cardio by preference, protein 2.0 to 2.4 g/kg.
- **Hypertrophy:** volume is the main driver; light or heavy loads both work near failure; small surplus, 1.6 to 2.2 g/kg protein.
- **Strength:** heavy loads (75 to 90%), modest volume, frequent practice of the main lifts. The only goal where gym access really matters.
- **Endurance:** mostly easy aerobic work, 1 to 2 interval sessions, 2 heavy lifting sessions, carbs scaled to training hours.
- **General health:** WHO minimums; 30 to 60 minutes of strength a week gets most of the benefit.
- **26% to 16% body fat (worked example, a made-up 92 kg man):** about 17 to 25 weeks of dieting, roughly 20 to 30 weeks with diet breaks. Home body fat readings are rough, so the app should track trends.
- **Uberman:** sleep is part of the plan. Short sleep shifted weight loss from fat to muscle in a controlled trial, so Uberman's sleep data should drive training and calorie adjustments.

## Uberman app today

[Uberman](https://uberman.barrosbuilds.com/) is a daily checklist of 10 timed protocols, scheduled from the user's wake and bed times. It tracks a daily score out of 10, a 7-day view and a streak (a day counts at 7/10), stored on the device.

| # | Protocol | What it asks |
| --- | --- | --- |
| 1 | Water | 500 ml to 1 L on waking, before coffee |
| 2 | Morning light | Outdoors in the first hour, no sunglasses |
| 3 | Train early | Strength or cardio in the first 3 hours, one rest day a week |
| 4 | Focus block | 90 to 120 minutes, phone out of the room |
| 5 | Physiological sigh | Double inhale, long exhale when stressed |
| 6 | Food and walking | Protein and plants, 5 to 10 minute walk after meals |
| 7 | Late-day light | A few minutes outdoors before dark |
| 8 | Dim the evening | Low lamps, screens off late evening |
| 9 | Goal-free time | No phone, no target, once a day |
| 10 | Sleep dark | Dark room or mask, long exhales if you wake |

This table groups the protocols by theme. In `content.json` "Eat for steady energy, walk after meals" is protocol 9 and "Goal-free time" is 10.

**Gaps the new app fills:** Uberman says "train" and "protein and plants" but has no workouts, no programming, no calorie or macro targets and no body composition goal. The new app should own those, and treat Uberman's train and food protocols as the hooks where the two apps meet. Cold exposure and supplement detail are not covered in Uberman either; they are out of scope here unless the owner wants them.

## Shared training principles

The same five dials drive every goal: weekly volume, load, effort (how close to failure), frequency and progression. Goals differ in where each dial sits, not in the dials themselves.

| Variable | What the evidence says | Strength of evidence |
| --- | --- | --- |
| Weekly sets per muscle | More sets give more growth, with diminishing returns. About 4 sets a week is a minimum effective dose for growth; strength gains flatten past about 4 sets ([Pelland et al. 2024 preprint](https://sportrxiv.org/index.php/server/preprint/download/460/967/908)). | Moderate. Many studies, but the best meta-regression is not yet peer reviewed and fits only modestly. |
| Load (% of 1-rep max) | For growth, light (over 15 reps), moderate and heavy loads work about equally when sets go near failure. For strength, heavy beats light ([Lopez et al. 2021](https://jyx.jyu.fi/bitstreams/f20307ab-e6ed-4d8e-83af-6fb9830251a2/download)). Strength gains keep rising with heavier loads, slowing above about 70% ([Swinton et al. 2024](https://link.springer.com/article/10.1007/s40279-024-02006-3)). | Strong for the load and strength link. Moderate for load-independence of growth. |
| Effort (reps in reserve) | Going all the way to failure gives at most a trivial extra growth benefit over stopping 1 to 3 reps short ([Refalo et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9935748)). | Moderate. Small number of studies. |
| Frequency | Once weekly volume is equal, frequency barely matters for growth. It helps strength a little, likely through skill practice ([Pelland et al. 2024](https://sportrxiv.org/index.php/server/preprint/download/460/967/908); [Lyristakis et al. 2026](https://link.springer.com/10.1007/s40279-026-02432-5)). | Moderate. |
| Progression | Add reps, then load, within a rep range (double progression). Beginners progress session to session, intermediates week to week. | Strong in practice, limited head-to-head trials. |

**What this means for the app:** training each muscle 2 times a week, 10 to 20 hard sets a week, 1 to 3 reps short of failure, covers most users for most goals. The goal selector then shifts load and rep ranges, cardio dose and calories. Equipment matters less than people think: light loads taken close to failure still build muscle, so home and bodyweight plans are valid for hypertrophy and fat loss. Strength is the one goal where heavy external load is hard to replace.

## Goal: fat loss

Fat loss is driven by the calorie deficit; training decides whether the weight lost is fat or muscle. So the plan is lifting to keep muscle, cardio and daily steps to widen the deficit, and high protein.

**Training design**

- **Lifting:** 2 to 4 sessions a week, full body or upper/lower. Keep loads heavy enough to hold strength, about 6 to 15 reps, 1 to 3 reps in reserve. Volume can drop to about two thirds of a building phase (practical rule, limited direct evidence). In obese older adults, adding resistance training to a diet prevented about 93% of the lean mass loss seen with dieting alone ([Sardeli et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5946208)).
- **Cardio:** 150 to 300 minutes a week of moderate work, or less if part is intervals. HIIT and steady cardio give the same fat loss; HIIT just takes less time (about 27 vs 44 minutes a session) ([Kramer et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10624584/)). Let the user pick by preference.
- **Daily steps:** a step target (for example 8,000 to 10,000) is the easiest way to raise energy use without hurting lifting recovery.
- **Progression:** aim to keep loads and reps the same or rising. A falling strength trend is a sign the deficit is too steep or sleep is poor.

**Competing approaches**

| Approach | Claim | Evidence |
| --- | --- | --- |
| Diet only | Training doesn't matter for weight | Weight drops, but more of it is muscle. Weak case for skipping training. |
| Cardio-heavy | More cardio, more fat burned | Works for the deficit, but does not protect muscle on its own. |
| Lifting plus moderate cardio | Keep muscle, widen deficit | Best supported for body composition. Concurrent training does not reduce muscle or strength gains ([Schumann et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/)). |
| HIIT only | Afterburn burns more fat | No better than steady cardio for fat loss. Harder to recover from in a deficit. |
| Fasted cardio | Burns more fat | No difference in fat loss in a 4-week trial of 20 women ([Schoenfeld et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4242477)). Small study, so treat as preference. |

## Goal: hypertrophy

Muscle growth is mostly a function of hard sets per muscle per week. The app's job is to deliver enough of them, spread over the week, and add load or reps over time.

**Training design**

- **Volume:** start at 10 to 12 hard sets per muscle per week, progress toward 15 to 20. Higher volume kept adding growth in trained men up to 30 to 45 weekly sets, while strength did not change ([Schoenfeld et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131)). Very high volume is costly in time and recovery, so the app should cap it and only raise volume when progress stalls.
- **Load and reps:** 6 to 30 reps all work if sets end near failure ([Lopez et al. 2021](https://jyx.jyu.fi/bitstreams/f20307ab-e6ed-4d8e-83af-6fb9830251a2/download)). A practical default is 6 to 12 for big compound lifts and 10 to 20 for isolation and bodyweight moves.
- **Effort:** 0 to 3 reps in reserve. Failure is fine on isolation moves; avoid it on heavy squats and deadlifts.
- **Frequency:** each muscle 2 times a week is the practical default, mainly because it splits volume into manageable sessions.
- **Exercise selection:** one compound and one isolation per muscle where equipment allows. Include moves that load the muscle in a stretched position (for example Romanian deadlift, incline curl, deep squat), which recent studies suggest may add growth (evidence emerging, not settled).
- **Cardio:** keep 2 to 3 sessions of easy cardio for health. It does not blunt growth ([Schumann et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/)).

**Competing approaches**

| Approach | Claim | Evidence |
| --- | --- | --- |
| High volume (20+ sets) | More sets, more growth | Supported, with diminishing returns. Strong for beginners and intermediates, moderate at the high end. |
| Low volume, to failure (HIT style) | One all-out set is enough | Works, especially for beginners, but gives less growth than moderate volume. Moderate evidence. |
| Heavy only (under 6 reps) | Heavy load is needed to grow | Not needed. Light loads near failure grow muscle too. Strong evidence. |
| Bro split (each muscle once a week) | Frequency doesn't matter | Works if weekly volume is matched, but long sessions per muscle. Moderate evidence. |
| Lengthened-partial reps | Partial reps at the stretch grow more | Promising early studies. Weak evidence, so offer as an option, not a default. |

## Goal: strength

Strength is a skill plus muscle: lift heavy, practise the specific lifts often, and leave reps in the tank. This is the one goal where gym access clearly matters.

**Training design**

- **Load:** most work at 75 to 90% of 1-rep max (about 2 to 6 reps). Heavy loads beat light ones for strength ([Lopez et al. 2021](https://jyx.jyu.fi/bitstreams/f20307ab-e6ed-4d8e-83af-6fb9830251a2/download); [Swinton et al. 2024](https://link.springer.com/article/10.1007/s40279-024-02006-3)).
- **Volume:** strength gains flatten fast with more sets. About 4 to 10 hard sets per lift pattern per week is enough; extra volume serves muscle size, not strength ([Pelland et al. 2024](https://sportrxiv.org/index.php/server/preprint/download/460/967/908); [Schoenfeld et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131)).
- **Effort:** 1 to 3 reps in reserve on main lifts. Rate each set by reps in reserve (RPE) so loads adjust to the day ([Larsen et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)).
- **Frequency:** each main lift 2 to 3 times a week, for skill practice.
- **Periodization:** for trained lifters, rotating heavy, medium and light days (undulating) gives a small extra strength gain over linear plans ([Moesgaard et al. 2022](https://link.springer.com/10.1007/s40279-021-01636-1)). Beginners do fine with simple linear progression.
- **Rest:** 2 to 5 minutes between heavy sets.
- **Cardio:** fine for health. Keep hard cardio and heavy lifting at least 3 hours apart, since same-session cardio blunts explosive strength ([Schumann et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/)).
- **Home and bodyweight:** pure strength is limited without heavy load. The app should switch to harder progressions (single-leg squats, archer and one-arm push-ups, weighted backpack, bands) and set honest expectations.

**Competing approaches**

| Approach | Claim | Evidence |
| --- | --- | --- |
| Linear progression | Add weight every session | Best for beginners. Stalls within months. Strong practical record. |
| Undulating (daily or weekly) | Vary heavy, medium, light | Small edge for trained lifters. Moderate evidence. |
| Block periodization | Phases of volume, then intensity, then peak | Common in powerlifting. Limited head-to-head evidence. |
| RPE or velocity autoregulation | Adjust load to daily readiness | Small benefits over fixed percentages. Moderate to weak evidence. |
| High volume for strength | More sets, more strength | Little extra strength past a few sets a week. Moderate evidence against. |

## Goal: endurance

Endurance improves mostly with more easy aerobic time, plus a small dose of hard intervals, plus 2 lifting sessions to stay robust and economical.

**Training design**

- **Intensity split:** about 75 to 80% of sessions easy (can hold a conversation), the rest hard (intervals above threshold). Polarized training gave a small VO2max edge over other splits, but only in highly trained athletes and short studies; for recreational users the splits perform about the same ([Oliveira et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428)).
- **Volume:** 3 to 6 sessions a week. Raise weekly time by roughly 10% at a time, with an easier week every 3 to 4 weeks (practical rule, weak direct evidence).
- **Intervals:** 1 to 2 sessions a week, for example 4 x 4 minutes hard with 3 minutes easy.
- **Strength work:** 2 sessions a week, heavy (over 80% of 1-rep max) and low reps. Heavy lifting improves running economy; lighter circuit-style lifting does not clearly help ([Llanos-Lagos et al. 2024](https://link.springer.com/article/10.1007/s40279-023-01978-y)).
- **Modality:** running, cycling, rowing or swimming. Home users can use bike, skipping rope or brisk walking; bodyweight-only users can do running or circuits.

**Competing approaches**

| Approach | Claim | Evidence |
| --- | --- | --- |
| Polarized (80/20) | Mostly easy, some very hard | Small edge in elite and short studies. Moderate evidence. |
| Pyramidal | Mostly easy, some moderate, little very hard | Matches polarized over 12+ weeks. Moderate evidence. |
| Threshold-heavy | Lots of comfortably hard work | Time-efficient, but harder to recover from. Weaker evidence. |
| HIIT only | Short hard sessions replace volume | Fast early VO2max gains, but less durable for long events. Moderate evidence. |

## Goal: general health

General health is the minimum effective dose: 150 to 300 minutes of moderate cardio (or 75 to 150 vigorous) plus strength work for all major muscles on 2 or more days a week ([WHO](https://www.who.int/europe/news-room/fact-sheets/item/physical-activity)). Adults over 65 add balance work on 3 or more days.

- **Strength dose:** 30 to 60 minutes a week of muscle-strengthening is linked to 10 to 20% lower risk of death, heart disease and cancer. Benefits peak around 40 to 60 minutes a week; more is not clearly better for health ([Momma et al. 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9209691)).
- **Combine both:** people doing strength and aerobic work had about 40% lower all-cause mortality than people doing neither (same source). These are observational studies, rated very low certainty, so they show association, not proof.
- **Design:** 2 full-body sessions of 30 minutes, 3 cardio sessions of 30 to 50 minutes, and a daily step target. Effort can stay moderate (2 to 4 reps in reserve), which makes it the best default for beginners and for users who pick no goal.
- **Overlap with Uberman:** this goal is close to what Uberman's "Train early" and "walk after meals" protocols already ask for, so the two apps should share the same weekly activity log rather than count it twice.

## Sample weeks by goal and equipment

Each goal maps to a default week template; the equipment setting only swaps exercises, not the structure. These are starting templates for 3 to 5 available days, not evidence-tested programs.

**Weekly structure per goal**

| Goal | 3 days | 4 days | 5 days | Cardio and steps |
| --- | --- | --- | --- | --- |
| Fat loss | Full body x3 | Upper / lower x2 | Upper / lower x2 + 1 conditioning | 2 to 3 cardio sessions, 8,000 to 10,000 steps |
| Hypertrophy | Full body x3 | Upper / lower x2 | Push / pull / legs + upper / lower | 2 easy sessions |
| Strength | Full body x3 (squat, bench, deadlift rotated) | Upper / lower x2 (heavy and volume days) | 4 lifting + 1 technique day | 2 easy sessions, 3+ h from heavy lifts |
| Endurance | 2 runs/rides + 1 full body | 3 runs/rides + 1 heavy full body | 3 easy + 1 interval + 1 heavy full body (or 2 short) | Cardio is the main work |
| General health | 2 full body + 1 cardio | 2 full body + 2 cardio | 2 full body + 3 cardio | 7,000+ steps |

**Exercise swaps by equipment**

| Pattern | Gym | Home (dumbbells, bands, bench) | Bodyweight only |
| --- | --- | --- | --- |
| Squat | Back squat, leg press | Goblet squat, Bulgarian split squat | Split squat, pistol progression, jump squat |
| Hinge | Deadlift, Romanian deadlift | Dumbbell Romanian deadlift, hip thrust | Single-leg hip bridge, Nordic curl progression |
| Horizontal push | Bench press | Dumbbell floor or bench press | Push-up progressions (incline to archer) |
| Vertical push | Overhead press | Dumbbell overhead press | Pike push-up, handstand push-up progression |
| Horizontal pull | Cable or barbell row | Dumbbell row, band row | Inverted row under a table, towel row |
| Vertical pull | Pull-up, lat pulldown | Band pulldown, pull-up bar | Pull-up or door-frame row progressions |
| Arms and calves | Machines and cables | Dumbbell curls, extensions | Chin-ups, diamond push-ups, single-leg calf raise |
| Cardio | Treadmill, bike, rower | Bike, skipping rope | Running, brisk walking, circuits |

**Example: fat loss, 4 days, home**

1. Upper A: dumbbell bench 3x8-12, dumbbell row 3x8-12, overhead press 3x10-15, band pulldown 3x12-15, curls 2x12-15.
2. Lower A: goblet squat 3x10-15, dumbbell Romanian deadlift 3x10-12, split squat 2x10 each leg, calf raise 3x15-20.
3. Upper B: push-up variation 3 sets near failure, one-arm row 3x10-12, lateral raise 3x15-20, band face pull 2x15-20.
4. Lower B: Bulgarian split squat 3x8-12 each leg, hip thrust 3x10-15, single-leg calf raise 2x15.
5. Plus 2 cardio sessions (20 min intervals or 40 min steady) and a daily step target.

## Nutrition targets (v1: calories and macros)

The app estimates maintenance calories, applies a goal-specific surplus or deficit, sets protein first, then fat, then fills the rest with carbs. It then corrects the estimate every 2 weeks from the user's real weight trend.

**Step 1: resting energy.** Mifflin-St Jeor is the most accurate common equation, within 10% of measured for about 82% of people (87% non-obese, 75% obese) ([Frankenfield 2013](https://pubmed.ncbi.nlm.nih.gov/23631843/)). Weight in kg, height in cm, age in years:

```latex
\text{RMR}_{\text{men}} = 10W + 6.25H - 5A + 5 \qquad \text{RMR}_{\text{women}} = 10W + 6.25H - 5A - 161
```

When body fat % is known (the app asks for it), Katch-McArdle uses lean mass instead and suits lean or muscular users better:

```latex
\text{RMR} = 370 + 21.6 \times \text{LBM}_{kg}
```

**Step 2: maintenance.** Multiply by an activity factor (about 1.2 sedentary to 1.7 very active). This step is the weakest link, often off by 10 to 20%, so the app should treat it as a first guess and adapt from the weight trend.

**Step 3: goal adjustment and macros**

| Goal | Calories vs maintenance | Rate of change | Protein (g/kg body weight) | Fat | Carbs |
| --- | --- | --- | --- | --- | --- |
| Fat loss | -15 to -25% | Lose 0.5 to 1% of body weight a week | 2.0 to 2.4 (or 2.3 to 3.1 per kg lean mass) | 20 to 30% of calories | Rest |
| Hypertrophy | +10 to 20% (beginner), +5 to 10% (advanced) | Gain 0.25 to 0.5% a week | 1.6 to 2.2 | 0.5 to 1.5 g/kg | Rest, at least 3 to 5 g/kg |
| Strength | Maintenance to +10% | Stable or slow gain | 1.6 to 2.2 | 0.5 to 1.5 g/kg | Rest, at least 3 to 5 g/kg |
| Endurance | Maintenance (match training load) | Stable | 1.2 to 2.0 | At least 20% of calories | 5 to 7 g/kg (1 h a day), 6 to 10 g/kg (1 to 3 h a day) |
| General health | Maintenance, or mild deficit if overweight | Stable | 1.2 to 1.6 | 20 to 35% of calories | Rest |

Sources: fat loss from [Helms et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492) and [ISSN 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153); building from [Iraki et al. 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710); endurance from [Vitale and Getzin 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6628334/).

**Protein: evidence notes.** Muscle gains from extra protein flatten at about 1.6 g/kg a day on average, but the confidence interval runs up to 2.2, so 2.2 is the safe ceiling for building ([Morton et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/), strong evidence). In a deficit, higher intakes help keep muscle (moderate evidence). Spread it over 3 to 5 meals of about 0.25 to 0.4 g/kg each ([ISSN 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153)).

**Competing diet approaches.** Low-carb and low-fat diets give about the same weight loss: 6.0 vs 5.3 kg over 12 months in 609 adults, not a significant difference ([DIETFITS, Gardner et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5839290)). Keto and intermittent fasting work through the same calorie deficit. Treat them as preference filters in v2 recipes, not as separate goals (strong evidence for the calories-and-protein-first principle; weak evidence for any diet-specific advantage).

## Body fat target to timeline

In the worked example below, going from 26% to 16% body fat takes roughly 17 to 25 weeks of dieting, plus a buffer for breaks, if lean mass is kept. The app can compute this from three inputs: current weight, current body fat % and target body fat %.

**The formula.** Assume lean mass stays the same (realistic with lifting and high protein):

```latex
\text{Target weight} = \frac{\text{Current weight} \times (1 - \text{current BF})}{1 - \text{target BF}}
```

```latex
\text{Weeks} = \frac{\ln(\text{target weight} / \text{current weight})}{\ln(1 - r)} \quad r = \text{weekly loss rate}
```

**Worked example: 26% to 16%, for a made-up 92 kg man.** Lean mass is 68.1 kg, so target weight is 81.0 kg, a loss of about 11 kg of fat.

| Weekly loss rate | Weeks of dieting | Approx. daily deficit at start | Fits |
| --- | --- | --- | --- |
| 0.5% of body weight | about 25 | about 510 kcal | Easiest to sustain, best for muscle |
| 0.75% | about 17 | about 760 kcal | Good default |
| 1.0% | about 13 | about 1,010 kcal | Aggressive, more muscle and performance risk |

Daily deficit uses about 7,700 kcal per kg of mixed tissue lost; the true figure is higher for pure fat (about 9,400 kcal/kg) ([Hall et al. 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593)).

**Why real timelines run longer**

- **Metabolic slowdown.** Energy use falls as weight drops, so a fixed deficit shrinks over time. The old "3,500 kcal per pound" rule overestimates loss about twofold over a year ([Hall et al. 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593)). The app should recalculate targets every 2 weeks.
- **Slower at the end.** Leaner people should lose more slowly to protect muscle; keep within 0.5 to 1% a week and drift toward 0.5% in the last phase. The lower-rate-when-leaner rule is common coaching practice with weak direct evidence (range from [Helms et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492)).
- **Diet breaks.** In the MATADOR trial, 2 weeks of dieting followed by 2 weeks at maintenance gave more fat loss than continuous dieting (12.3 vs 8.0 kg) ([Byrne et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5803575)). One trial in obese men, so moderate evidence. A practical option: a 1 to 2 week maintenance break every 8 to 12 weeks. With breaks, plan roughly 20 to 30 weeks for the 26% to 16% example.

**Measurement caveat.** Across 15 impedance devices, total error against a lab reference ranged from about 3 to 13 percentage points of body fat ([Siedler et al. 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10404482)). The same scale is better at showing a trend than an absolute number. So the app should track the trend (same device, same time of day, weekly average) and pair it with waist measurement and weight, and present the target body fat % as an estimate.

## Sleep and recovery: the Uberman link

Sleep is not a side topic for body composition: short sleep shifts weight loss from fat to muscle. This is the strongest reason to run Uberman and the new app as one system.

| Finding | Result | Evidence |
| --- | --- | --- |
| Short sleep during a diet | Same calorie deficit for 14 days: with 8.5 h in bed, 56% of weight lost was fat; with 5.5 h, only 25%. Muscle loss rose about 60% and hunger went up ([Nedeltcheva et al. 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2951287)). | Moderate. 10 people, 2 weeks, but a tightly controlled crossover. |
| One night without sleep | Muscle protein synthesis fell 18%, testosterone fell 24%, cortisol rose 21% the next day ([Lamon et al. 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC7785053)). | Moderate for the acute effect, weak for long-term muscle outcomes. |

**How the two apps should connect**

- **Uberman feeds the new app.** Sleep window (bed and wake times), last night's sleep tick and the 7-day Uberman score become a readiness signal. Several poor nights in a row: hold loads instead of adding, cut 1 to 2 sets per session, and soften the deficit (for example from 0.75% to 0.5% a week).
- **The new app feeds Uberman.** The scheduled workout fills Uberman's "Train early" protocol, and the meal plan's protein and plant targets fill "Food and walking". One tick, two apps.
- **Timing.** Uberman schedules training in the first 3 hours after waking. Morning training is fine for all goals; the app should still allow evening sessions, ending hard training a few hours before the "Dim the evening" window (practical guidance, weak direct evidence).
- **Stress and recovery.** Uberman's physiological sigh and goal-free time are low-cost recovery tools; show them after hard sessions and during the deficit's hardest weeks (no direct evidence for body composition, so frame them as wellbeing).

## Implications for app design

The research supports one shared engine with goal presets, not five separate apps. Goals change the numbers (load, rep range, cardio dose, calories); the structure stays the same.

**Onboarding (in this order)**

1. Goal: fat loss, hypertrophy, strength, endurance, general health. Allow a primary and a secondary goal (for example fat loss plus strength), since most users mix them. (Owner's decision, 14 December 2026: one goal only in v1. See `prd.md`.)
2. Body data: sex, age, height, weight, current body fat % (or "don't know" with a photo or waist-based estimate), target body fat %.
3. Training setup: equipment (gym, home with a kit checklist, bodyweight), days per week (2 to 6), session length, experience level.
4. Uberman link: import wake and bed times so both apps share one schedule.

**Engine rules**

- **Training:** each muscle about 2 times a week; weekly sets by goal and experience (beginner 8 to 12, intermediate 12 to 18); rep range and reps in reserve by goal; exercise picked from a pattern library filtered by equipment.
- **Progression:** double progression (reps, then load). Users log reps and reps in reserve; the app suggests the next load.
- **Nutrition v1:** Mifflin-St Jeor, or Katch-McArdle when body fat is known; goal adjustment; protein first; recalibrate every 2 weeks from the 7-day average weight trend.
- **Body fat target:** show target weight, weeks needed at 3 rates and a projected finish date. Recompute every 2 weeks and offer a diet break every 8 to 12 weeks.
- **Guardrails:** cap loss at 1% a week and gain at 0.5% a week; minimum calories (for example never below resting energy); flag when strength falls 3 sessions in a row; screen for medical conditions, pregnancy and eating disorder history and point those users to a professional.
- **Readiness:** combine Uberman sleep data with logged performance to hold or progress.

**Nutrition roadmap**

- **v1:** calories and macros per day, with training and rest day variants for endurance and strength.
- **v2:** recipes scaled to hit the day's macros, filtered by diet preference (vegetarian, low-carb, and so on, which the research treats as preferences, not goals).
- **v3:** weekly meal plan built from v2 recipes, plus a merged shopping list.

**Open questions**

- The owner's current weight, height and body fat measurement method, so the worked example can use real numbers.
- Should the app support a secondary goal from day one, or one goal only in v1?
- Should Uberman and the new app share one account and data store, or stay separate apps that sync?

## Nutrition gaps (added and approved 14 December 2026)

Three details the PRD needs that the sections above did not source. Figures marked **verified** were checked against the source text on 14 December 2026; figures marked **unverified** come from search summaries only, because the source page could not be opened, and must not be built on until checked.

### Activity factor: from resting energy to maintenance

- **The sourced scale.** The FAO/WHO/UNU expert report defines the physical activity level as PAL = TEE/BMR over 24 hours and gives three lifestyle bands: sedentary or light 1.40 to 1.69, active or moderately active 1.70 to 1.99, vigorous 2.00 to 2.40. Values above 2.40 "are difficult to maintain over a long period of time" ([FAO/WHO/UNU, Human energy requirements, ch. 5](https://www.fao.org/4/y5686e/y5686e07.htm), Table 5.3, **verified**).
- **The common calculator scale** (1.2 sedentary, 1.375, 1.55, 1.725, 1.9) is repeated by many calculators, but no primary source was found. It is usually credited to an exercise physiology textbook (McArdle, Katch and Katch), which could not be checked (**unverified**). Its 1.2 "sedentary" sits below the lowest level FAO describes as sustainable for free-living adults (1.40).
- **Individual error.** The research above already notes this step is often off by 10 to 20%. A figure of about ±0.3 PAL units for one person appeared in a search summary but is not on the FAO page (**unverified**).

**Rule (approved; the cut-offs are a guess based on the FAO bands):** set the level from training days and daily steps, never above 2.0 in v1. The 2-week recalibration corrects the starting guess from the real weight trend.

| Level | Training days a week | Typical daily steps | PAL |
| --- | --- | --- | --- |
| Low | 0 to 2 | under 5,000 | 1.40 |
| Light | 2 to 3 | 5,000 to 7,500 | 1.55 |
| Active | 3 to 5 | 7,500 to 10,000 | 1.70 |
| Very active | 5 or more | over 10,000 | 1.85 |

When days and steps point to different levels, take the lower one. A wrong guess in either direction is caught by recalibration, and the guardrails (never below resting energy, never more than 1% a week) still apply.

### Waist-based body fat estimate (for "I don't know")

- **Relative fat mass (RFM):** body fat % = 64 − 20 × (height ÷ waist) + 12 × sex, with sex = 0 for men and 1 for women, height and waist in the same unit ([Woolcott and Bergman 2018, Sci Rep 8:10980](https://pmc.ncbi.nlm.nih.gov/articles/PMC6054651/), **verified**).
- **How it was built:** US adults aged 20 and over from NHANES, measured by DXA. 12,581 people to build the equation (1999 to 2004) and 3,456 to test it (2005 to 2006) (**verified**).
- **How good it is:** in the test group, adjusted R² against DXA was 0.75 for men and 0.69 for women. About 89% of men and 92% of women landed within 20% (relative) of their DXA value. It beat BMI for men and was about as good as BMI for women (**verified**).
- **Limits stated by the authors:** less accurate in leaner people and in older people; waist measurement is not standardised and varies; tested only in US adults (**verified**).
- **Worked example:** a 183 cm man with a 98 cm waist gets 64 − 20 × (183 ÷ 98) ≈ 26.7%, close to the 26% in the worked example above.

**Implication for the app:** show the RFM result as a rough starting estimate, rounded to the nearest whole number, with the plain note that it can be about 5 points out either way. (Derived: 20% relative error at about 25% body fat is about 5 points.) Let the user replace it with a scale or DXA reading, and track the trend, not the number. The waist measurement instructions should follow the paper's methods, which still need checking.

### Health check: who should not get a calorie deficit

- **Calorie tracking and eating disorders.** Of 105 people from a community eating disorder clinic, 74.3% had used MyFitnessPal to track calories, and 73.1% of those said it at least somewhat contributed to their eating disorder (30.3% said "very much"). The data are retrospective and self-reported, so they cannot show cause ([Levinson, Fewell and Brosof 2017, Eat Behav 27:14–16](https://pmc.ncbi.nlm.nih.gov/articles/PMC5700836/), **verified**). Other studies found similar associations in college students and men, and one month of tracking did not raise risk in low-risk women (search summaries only, **unverified**).
- **SCOFF screening questionnaire.** Five yes/no questions, widely used. A meta-analysis reported pooled sensitivity of about 0.86 and specificity of about 0.83, but its authors said the evidence is not enough to use it for screening in primary care and community settings, and community studies found much lower sensitivity (about 54%) (all **unverified**: the review and the original BMJ paper could not be opened). Not used in v1.
- **PAR-Q+ (exercise readiness).** Its form says the whole questionnaire must be used with no changes (from the form, **unverified** here). The app can link to it but should not copy or shorten it.

**Health check (approved):** four direct yes/no questions, not a diagnostic screen. They are asked before any calorie target is shown and stored only on the device.

1. Are you under 18?
2. Are you pregnant or breastfeeding?
3. Have you ever had an eating disorder, or been treated for one?
4. Do you have a medical condition, or take medication, that affects your weight, heart or blood sugar?

Any yes, or "prefer not to say": no calorie deficit, maintenance targets only, and a short note to check with a professional first. Training stays available. A yes to question 3 also hides every calorie and macro number: the Eat tab shows only the protein-and-plants habit and the note (owner's decision, 14 December 2026, following the MyFitnessPal finding above).

## Sources

All pages opened 8 December 2026, except the "Nutrition gaps" sources, opened 14 December 2026.

- [Uberman app](https://uberman.barrosbuilds.com/)
- Pelland et al. 2024, weekly volume and frequency dose-response, [SportRxiv preprint](https://sportrxiv.org/index.php/server/preprint/download/460/967/908) (not peer reviewed)
- Lyristakis et al. 2026, training variables and strength, [Sports Medicine](https://link.springer.com/10.1007/s40279-026-02432-5)
- Lopez et al. 2021, load and hypertrophy and strength, [Med Sci Sports Exerc](https://jyx.jyu.fi/bitstreams/f20307ab-e6ed-4d8e-83af-6fb9830251a2/download)
- Swinton et al. 2024, dose-response across outcomes, [Sports Medicine](https://link.springer.com/article/10.1007/s40279-024-02006-3)
- Refalo et al. 2023, proximity to failure and hypertrophy, [Sports Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC9935748)
- Schoenfeld et al. 2019, volume in trained men, [Med Sci Sports Exerc](https://pmc.ncbi.nlm.nih.gov/articles/PMC6303131)
- Moesgaard et al. 2022, periodization, [Sports Medicine](https://link.springer.com/10.1007/s40279-021-01636-1)
- Larsen et al. 2021, autoregulation, [PeerJ](https://pmc.ncbi.nlm.nih.gov/articles/PMC7810043)
- Schumann et al. 2022, concurrent training, [Sports Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC8891239/)
- Sardeli et al. 2018, resistance training during diet, [Nutrients](https://pmc.ncbi.nlm.nih.gov/articles/PMC5946208)
- Kramer et al. 2023, HIIT vs continuous cardio for fat, [J Exerc Sci Fit](https://pmc.ncbi.nlm.nih.gov/articles/PMC10624584/)
- Schoenfeld et al. 2014, fasted vs fed cardio, [JISSN](https://pmc.ncbi.nlm.nih.gov/articles/PMC4242477)
- Oliveira et al. 2024, endurance intensity distribution, [Sports Medicine](https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428)
- Llanos-Lagos et al. 2024, strength training and running economy, [Sports Medicine](https://link.springer.com/article/10.1007/s40279-023-01978-y)
- WHO physical activity guidelines, [fact sheet](https://www.who.int/europe/news-room/fact-sheets/item/physical-activity)
- Momma et al. 2022, muscle-strengthening and mortality, [BJSM](https://pmc.ncbi.nlm.nih.gov/articles/PMC9209691)
- Frankenfield 2013, resting energy equations, [Clin Nutr](https://pubmed.ncbi.nlm.nih.gov/23631843/)
- Helms et al. 2014, contest prep nutrition, [JISSN](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492)
- Jäger et al. 2017, ISSN protein position stand, [JISSN](https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153)
- Morton et al. 2018, protein and muscle gains, [BJSM](https://pmc.ncbi.nlm.nih.gov/articles/PMC5867436/)
- Iraki et al. 2019, off-season nutrition, [Sports](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710)
- Vitale and Getzin 2019, endurance nutrition, [Nutrients](https://pmc.ncbi.nlm.nih.gov/articles/PMC6628334/)
- Gardner et al. 2018, DIETFITS low-fat vs low-carb, [JAMA](https://pmc.ncbi.nlm.nih.gov/articles/PMC5839290)
- Hall et al. 2011, energy imbalance and body weight, [Lancet](https://pmc.ncbi.nlm.nih.gov/articles/PMC3880593)
- Byrne et al. 2018, MATADOR diet breaks, [Int J Obes](https://pmc.ncbi.nlm.nih.gov/articles/PMC5803575)
- Siedler et al. 2023, accuracy of impedance devices, [Br J Nutr](https://pmc.ncbi.nlm.nih.gov/articles/PMC10404482)
- Nedeltcheva et al. 2010, sleep and dieting, [Ann Intern Med](https://pmc.ncbi.nlm.nih.gov/articles/PMC2951287)
- Lamon et al. 2021, sleep deprivation and muscle protein synthesis, [Physiol Rep](https://pmc.ncbi.nlm.nih.gov/articles/PMC7785053)
- FAO/WHO/UNU, Human energy requirements, chapter 5 (adults), [FAO](https://www.fao.org/4/y5686e/y5686e07.htm)
- Woolcott and Bergman 2018, relative fat mass, [Sci Rep](https://pmc.ncbi.nlm.nih.gov/articles/PMC6054651/)
- Levinson, Fewell and Brosof 2017, MyFitnessPal use in eating disorders, [Eat Behav](https://pmc.ncbi.nlm.nih.gov/articles/PMC5700836/)
