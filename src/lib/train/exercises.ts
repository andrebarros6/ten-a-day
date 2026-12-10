/* Exercise library and movement slots, ported from Chalk Up (the earlier lifting-plan builder).
   Names follow Liftosaur's naming so a plan can still be exported there later. */

export type Muscle = "legs" | "glutes" | "chest" | "shoulders" | "back" | "arms" | "calves" | "core";
export type Kind = "main" | "compound" | "iso" | "bw";
/** Equipment a user can own. A gym has all of it. */
export type Kit = "barbell" | "dumbbells" | "bench" | "pullupbar" | "bands" | "machines";
/** Lift whose estimated working weight sets this exercise's starting load. */
export type Anchor = "S" | "B" | "D" | "O";

export type Exercise = {
  name: string;
  kind: Kind;
  muscle: Muscle;
  anchor: Anchor | null;
  /** Share of the anchor lift's working weight. */
  ratio: number;
  /** Barbell, dumbbells (pair or single), machine or cable, bodyweight, band. */
  eq: "bb" | "db" | "d1" | "mc" | "cb" | "ez" | "bw" | "bd";
  needs: Kit[];
  /** Loads the knee deeply, the lower back, or the shoulder overhead. */
  knee: boolean;
  back: boolean;
  shoulder: boolean;
  /** Small muscle: higher reps, shorter rest. */
  small: boolean;
  /** One side at a time: takes longer. */
  unilateral: boolean;
  pullup: boolean;
  crunch: boolean;
  deadlift: boolean;
  /** Harder bodyweight or band variation to move to at the top of the rep range. */
  next: string | null;
  cue: string | null;
};

type Row = [Exercise["eq"], Kind, Anchor | null, number, Muscle, string];

// flags: k knee, b lower back, s overhead/shoulder, sm small muscle, pl pull-up family,
//        un one side at a time, dl deadlift (one set fewer), cr crunch family
const ROWS: Record<string, Row> = {
  Squat: ["bb", "main", "S", 1, "legs", "k"],
  "Box Squat": ["bb", "compound", "S", 0.85, "legs", ""],
  "Front Squat": ["bb", "compound", "S", 0.75, "legs", "k"],
  "Leg Press": ["mc", "compound", "S", 1.5, "legs", ""],
  "Goblet Squat": ["d1", "compound", "S", 0.3, "legs", "k"],
  "Box Squat, Dumbbell": ["d1", "compound", "S", 0.3, "legs", ""],
  "Bulgarian Split Squat": ["db", "compound", "S", 0.15, "legs", "k un"],
  "Reverse Lunge": ["db", "compound", "S", 0.15, "legs", "un"],
  "Lunge, Dumbbell": ["db", "compound", "S", 0.15, "legs", "k un"],
  "Step up": ["db", "compound", "S", 0.12, "legs", "k un"],
  "Split Squat": ["db", "compound", "S", 0.15, "legs", "k un"],
  "Reverse Lunge, Barbell": ["bb", "compound", "S", 0.5, "legs", "un"],
  "Split Squat, Barbell": ["bb", "compound", "S", 0.45, "legs", "k un"],
  "Leg Extension": ["mc", "iso", "S", 0.4, "legs", "k"],
  "Bulgarian Split Squat, Bodyweight": ["bw", "bw", null, 0, "legs", "k un"],
  "Squat, Bodyweight": ["bw", "bw", null, 0, "legs", ""],
  "Reverse Lunge, Bodyweight": ["bw", "bw", null, 0, "legs", "un"],
  "Step up, Bodyweight": ["bw", "bw", null, 0, "legs", "un"],
  "Lunge, Bodyweight": ["bw", "bw", null, 0, "legs", "k un"],
  "Split Squat, Bodyweight": ["bw", "bw", null, 0, "legs", "k un"],

  Deadlift: ["bb", "main", "D", 1, "glutes", "b dl"],
  "Romanian Deadlift, Barbell": ["bb", "compound", "D", 0.6, "glutes", "b"],
  "Romanian Deadlift": ["db", "compound", "D", 0.2, "glutes", "b"],
  "Deadlift, Dumbbell": ["db", "compound", "D", 0.22, "glutes", "b"],
  "Hip Thrust": ["bb", "compound", "D", 0.6, "glutes", ""],
  "Glute Bridge, Barbell": ["bb", "compound", "D", 0.6, "glutes", ""],
  "Glute Bridge": ["d1", "compound", "D", 0.25, "glutes", ""],
  "Single Leg Deadlift": ["db", "compound", "D", 0.1, "glutes", "un"],
  "Seated Leg Curl": ["mc", "iso", "D", 0.25, "glutes", ""],
  "Lying Leg Curl": ["mc", "iso", "D", 0.25, "glutes", ""],
  "Single Leg Deadlift, Bodyweight": ["bw", "bw", null, 0, "glutes", "un"],
  "Single Leg Hip Thrust": ["bw", "bw", null, 0, "glutes", "un"],
  "Hip Thrust, Bodyweight": ["bw", "bw", null, 0, "glutes", ""],
  "Single Leg Glute Bridge Bent Knee": ["bw", "bw", null, 0, "glutes", "un"],

  "Bench Press": ["bb", "main", "B", 1, "chest", ""],
  "Bench Press, Dumbbell": ["db", "compound", "B", 0.35, "chest", ""],
  "Chest Press, Leverage Machine": ["mc", "compound", "B", 0.8, "chest", ""],
  "Incline Bench Press, Dumbbell": ["db", "compound", "B", 0.3, "chest", ""],
  "Incline Bench Press": ["bb", "compound", "B", 0.8, "chest", ""],
  "Incline Chest Press, Leverage Machine": ["mc", "compound", "B", 0.6, "chest", ""],
  "Bench Press Close Grip": ["bb", "compound", "B", 0.85, "arms", ""],
  "Chest Fly, Cable": ["cb", "iso", "B", 0.12, "chest", ""],
  "Pec Deck": ["mc", "iso", "B", 0.5, "chest", ""],
  "Chest Fly": ["db", "iso", "B", 0.15, "chest", ""],
  "Incline Chest Fly": ["db", "iso", "B", 0.12, "chest", ""],
  "Push Up": ["bw", "bw", null, 0, "chest", ""],
  "Diamond Push Up": ["bw", "bw", null, 0, "arms", ""],
  "Incline Push Up": ["bw", "bw", null, 0, "chest", ""],

  "Overhead Press": ["bb", "main", "O", 1, "shoulders", "s"],
  "Overhead Press, Dumbbell": ["db", "compound", "O", 0.35, "shoulders", "s"],
  "Arnold Press": ["db", "compound", "O", 0.3, "shoulders", "s"],
  "Pike Push Up": ["bw", "bw", null, 0, "shoulders", "s"],
  "Lateral Raise": ["db", "iso", "O", 0.2, "shoulders", "sm"],
  "Lateral Raise, Cable": ["cb", "iso", "O", 0.12, "shoulders", "sm"],
  "Lateral Raise, Band": ["bd", "bw", null, 0, "shoulders", "sm"],
  "Upright Row, Barbell": ["bb", "iso", "O", 0.7, "shoulders", "s"],
  "Reverse Fly": ["db", "iso", "O", 0.15, "shoulders", "sm"],
  "Reverse Fly, Leverage Machine": ["mc", "iso", "O", 0.6, "shoulders", "sm"],
  "Band Pull Apart": ["bd", "bw", null, 0, "shoulders", "sm"],
  "Prone Y Raise": ["bw", "bw", null, 0, "shoulders", "sm"],

  "Seated Row": ["cb", "compound", "B", 0.8, "back", ""],
  "Bent Over Row": ["bb", "compound", "B", 0.75, "back", "b"],
  "Pendlay Row": ["bb", "compound", "B", 0.7, "back", "b"],
  "T Bar Row": ["mc", "compound", "B", 0.6, "back", ""],
  "Bent Over One Arm Row": ["d1", "compound", "B", 0.35, "back", "un"],
  "Incline Row": ["db", "compound", "B", 0.25, "back", ""],
  "Bent Over Row, Dumbbell": ["db", "compound", "B", 0.3, "back", "b"],
  "Inverted Row": ["bw", "bw", null, 0, "back", ""],
  "Seated Row, Band": ["bd", "bw", null, 0, "back", ""],
  "Doorway Row": ["bw", "bw", null, 0, "back", "un"],
  "Lat Pulldown": ["cb", "compound", "B", 0.8, "back", ""],
  "Pull Up": ["bw", "bw", null, 0, "back", "pl"],
  "Chin Up": ["bw", "bw", null, 0, "back", "pl"],
  Pullover: ["d1", "iso", "B", 0.3, "back", ""],

  "Bicep Curl": ["db", "iso", "B", 0.15, "arms", ""],
  "Hammer Curl": ["db", "iso", "B", 0.15, "arms", ""],
  "Incline Curl": ["db", "iso", "B", 0.12, "arms", ""],
  "Preacher Curl": ["db", "iso", "B", 0.12, "arms", ""],
  "Concentration Curl": ["d1", "iso", "B", 0.12, "arms", "un"],
  "Bicep Curl, Barbell": ["bb", "iso", "B", 0.4, "arms", ""],
  "Reverse Curl, Barbell": ["bb", "iso", "B", 0.3, "arms", ""],
  "Bicep Curl, Band": ["bd", "bw", null, 0, "arms", "sm"],
  "Triceps Pushdown": ["cb", "iso", "B", 0.35, "arms", ""],
  "Triceps Pushdown, Band": ["bd", "bw", null, 0, "arms", "sm"],
  "Triceps Extension": ["d1", "iso", "B", 0.25, "arms", ""],
  Skullcrusher: ["ez", "iso", "B", 0.3, "arms", ""],
  "Skullcrusher, Barbell": ["bb", "iso", "B", 0.35, "arms", ""],
  "Skullcrusher, Dumbbell": ["db", "iso", "B", 0.12, "arms", ""],
  "Bench Dip": ["bw", "bw", null, 0, "arms", "s"],

  "Standing Calf Raise, Leverage Machine": ["mc", "iso", "S", 0.8, "calves", "sm"],
  "Seated Calf Raise, Leverage Machine": ["mc", "iso", "S", 0.4, "calves", "sm"],
  "Standing Calf Raise": ["db", "iso", "S", 0.2, "calves", "sm"],
  "Seated Calf Raise, Dumbbell": ["db", "iso", "S", 0.25, "calves", "sm"],
  "Standing Calf Raise, Barbell": ["bb", "iso", "S", 0.6, "calves", "sm"],
  "Standing Calf Raise, Bodyweight": ["bw", "bw", null, 0, "calves", "sm"],

  "Cable Crunch": ["cb", "iso", "B", 0.4, "core", ""],
  "Hanging Knee Raise": ["bw", "bw", null, 0, "core", "cr"],
  Crunch: ["bw", "bw", null, 0, "core", "cr"],
  "Reverse Crunch": ["bw", "bw", null, 0, "core", "cr"],
  "Dead Bug": ["bw", "bw", null, 0, "core", "cr"],
  "Bicycle Crunch": ["bw", "bw", null, 0, "core", "cr"],
};

/** Exercises that need a bench or a pull-up bar on top of their main equipment. */
const NEEDS_BENCH = new Set([
  "Bench Press",
  "Incline Bench Press",
  "Bench Press Close Grip",
  "Bench Press, Dumbbell",
  "Incline Bench Press, Dumbbell",
  "Chest Fly",
  "Incline Chest Fly",
  "Incline Row",
  "Incline Curl",
  "Preacher Curl",
  "Skullcrusher, Barbell",
  "Skullcrusher, Dumbbell",
  "Hip Thrust",
  "Pullover",
]);
const NEEDS_BAR = new Set(["Pull Up", "Chin Up", "Hanging Knee Raise"]);

/** Bodyweight and band progressions: the next harder variation of the same movement. */
const NEXT: Record<string, string> = {
  "Incline Push Up": "Push Up",
  "Push Up": "Diamond Push Up",
  "Squat, Bodyweight": "Split Squat, Bodyweight",
  "Split Squat, Bodyweight": "Bulgarian Split Squat, Bodyweight",
  "Step up, Bodyweight": "Reverse Lunge, Bodyweight",
  "Reverse Lunge, Bodyweight": "Lunge, Bodyweight",
  "Hip Thrust, Bodyweight": "Single Leg Hip Thrust",
  "Single Leg Glute Bridge Bent Knee": "Single Leg Hip Thrust",
  "Doorway Row": "Inverted Row",
  "Inverted Row": "Chin Up",
  "Chin Up": "Pull Up",
  Crunch: "Reverse Crunch",
  "Dead Bug": "Reverse Crunch",
  "Bicycle Crunch": "Reverse Crunch",
  "Reverse Crunch": "Hanging Knee Raise",
};

const CUES: Record<string, string> = {
  "Pull Up": "Not at the target reps yet? Loop a band over the bar, or jump up and lower yourself slowly.",
  "Chin Up": "Not at the target reps yet? Loop a band over the bar, or jump up and lower yourself slowly.",
  "Inverted Row": "Use a low bar, rings or a sturdy table edge. Walk your feet forward to make it harder.",
  "Push Up": "Too hard for now? Put your hands on a bench until you reach the top of the rep range.",
  "Bench Dip": "Hands on a sturdy chair or bench behind you.",
  "Doorway Row": "Hold both sides of a sturdy door frame, lean back with straight arms, and pull your chest to the frame. One arm at a time is harder.",
  "Prone Y Raise": "Lie face down, arms in a Y, thumbs up. Lift your arms and hold for a second at the top.",
};

function needsOf(name: string, eq: Exercise["eq"]): Kit[] {
  const n: Kit[] = [];
  if (eq === "bb") n.push("barbell");
  if (eq === "db" || eq === "d1") n.push("dumbbells");
  if (eq === "mc" || eq === "cb" || eq === "ez") n.push("machines");
  if (eq === "bd") n.push("bands");
  if (NEEDS_BENCH.has(name)) n.push("bench");
  if (NEEDS_BAR.has(name)) n.push("pullupbar");
  return n;
}

export const EX: Record<string, Exercise> = Object.fromEntries(
  Object.entries(ROWS).map(([name, [eq, kind, anchor, ratio, muscle, flags]]) => {
    const f = " " + flags + " ";
    const has = (x: string) => f.includes(" " + x + " ");
    const ex: Exercise = {
      name,
      kind,
      muscle,
      anchor,
      ratio,
      eq,
      needs: needsOf(name, eq),
      knee: has("k"),
      back: has("b"),
      shoulder: has("s"),
      small: has("sm"),
      unilateral: has("un"),
      pullup: has("pl"),
      crunch: has("cr"),
      deadlift: has("dl"),
      next: NEXT[name] ?? null,
      cue: CUES[name] ?? null,
    };
    return [name, ex];
  }),
);

export type Slot =
  | "squat"
  | "quad2"
  | "quadiso"
  | "hinge"
  | "hinge2"
  | "hamcurl"
  | "hpush"
  | "hpush2"
  | "chestiso"
  | "vpush"
  | "vpush2"
  | "hpull"
  | "hpull2"
  | "vpull"
  | "sidedelt"
  | "reardelt"
  | "biceps"
  | "triceps"
  | "calves"
  | "core";

/** Chalk Up's four equipment profiles. A home kit maps to the closest one. */
export type Profile = "gym" | "barbell" | "dumbbell" | "bodyweight";
const PROFILES: Profile[] = ["gym", "barbell", "dumbbell", "bodyweight"];

// Candidates per movement slot, per profile, in order of preference.
// A leading "!" means: skip for beginners when an easier option is left.
const SLOTS: Record<Slot, Record<Profile, string[]>> = {
  squat: {
    gym: ["Squat", "Leg Press"],
    barbell: ["Squat", "Box Squat"],
    dumbbell: ["Goblet Squat", "Box Squat, Dumbbell"],
    bodyweight: ["Bulgarian Split Squat, Bodyweight", "Squat, Bodyweight"],
  },
  quad2: {
    gym: ["Leg Press", "Bulgarian Split Squat", "Reverse Lunge", "Goblet Squat"],
    barbell: ["Front Squat", "Reverse Lunge, Barbell", "Split Squat, Barbell", "Box Squat"],
    dumbbell: ["Bulgarian Split Squat", "Reverse Lunge", "Lunge, Dumbbell", "Step up"],
    bodyweight: ["Reverse Lunge, Bodyweight", "Step up, Bodyweight", "Lunge, Bodyweight", "Squat, Bodyweight"],
  },
  quadiso: {
    gym: ["Leg Extension"],
    barbell: ["Split Squat, Barbell", "Reverse Lunge, Barbell"],
    dumbbell: ["Split Squat", "Step up"],
    bodyweight: ["Step up, Bodyweight", "Squat, Bodyweight", "Split Squat, Bodyweight"],
  },
  hinge: {
    gym: ["Deadlift", "Hip Thrust"],
    barbell: ["Deadlift", "Hip Thrust"],
    dumbbell: ["Romanian Deadlift", "Deadlift, Dumbbell", "Glute Bridge"],
    bodyweight: ["Single Leg Deadlift, Bodyweight", "Single Leg Hip Thrust", "Hip Thrust, Bodyweight"],
  },
  hinge2: {
    gym: ["Romanian Deadlift, Barbell", "Hip Thrust", "Romanian Deadlift"],
    barbell: ["Romanian Deadlift, Barbell", "Hip Thrust", "Glute Bridge, Barbell"],
    dumbbell: ["Single Leg Deadlift", "Glute Bridge", "Romanian Deadlift"],
    bodyweight: ["Single Leg Hip Thrust", "Single Leg Glute Bridge Bent Knee", "Hip Thrust, Bodyweight"],
  },
  hamcurl: {
    gym: ["Seated Leg Curl", "Lying Leg Curl"],
    barbell: ["Glute Bridge, Barbell", "Hip Thrust"],
    dumbbell: ["Glute Bridge", "Single Leg Glute Bridge Bent Knee"],
    bodyweight: ["Single Leg Glute Bridge Bent Knee", "Hip Thrust, Bodyweight"],
  },
  hpush: {
    gym: ["Bench Press", "Bench Press, Dumbbell", "Chest Press, Leverage Machine"],
    barbell: ["Bench Press"],
    dumbbell: ["Bench Press, Dumbbell", "Push Up"],
    bodyweight: ["Push Up", "Diamond Push Up"],
  },
  hpush2: {
    gym: [
      "Incline Bench Press, Dumbbell",
      "Incline Bench Press",
      "Chest Press, Leverage Machine",
      "Bench Press, Dumbbell",
    ],
    barbell: ["Incline Bench Press", "Bench Press Close Grip", "Push Up"],
    dumbbell: ["Incline Bench Press, Dumbbell", "Push Up"],
    bodyweight: ["Diamond Push Up", "Incline Push Up", "Push Up"],
  },
  chestiso: {
    gym: ["Chest Fly, Cable", "Pec Deck", "Chest Fly"],
    barbell: ["Push Up"],
    dumbbell: ["Chest Fly", "Incline Chest Fly"],
    bodyweight: ["Incline Push Up"],
  },
  vpush: {
    gym: [
      "Overhead Press",
      "Overhead Press, Dumbbell",
      "Incline Bench Press, Dumbbell",
      "Incline Chest Press, Leverage Machine",
    ],
    barbell: ["Overhead Press", "Incline Bench Press"],
    dumbbell: ["Overhead Press, Dumbbell", "Arnold Press", "Incline Bench Press, Dumbbell"],
    bodyweight: ["Pike Push Up", "Incline Push Up"],
  },
  vpush2: {
    gym: ["Overhead Press, Dumbbell", "Overhead Press", "Incline Chest Press, Leverage Machine"],
    barbell: ["Overhead Press", "Incline Bench Press"],
    dumbbell: ["Arnold Press", "Overhead Press, Dumbbell", "Incline Chest Fly"],
    bodyweight: ["Pike Push Up", "Incline Push Up"],
  },
  hpull: {
    gym: ["Seated Row", "Bent Over One Arm Row", "T Bar Row", "Bent Over Row"],
    barbell: ["Bent Over Row", "Inverted Row", "Pendlay Row"],
    dumbbell: ["Bent Over One Arm Row", "Incline Row", "Bent Over Row, Dumbbell"],
    bodyweight: ["Inverted Row", "Seated Row, Band", "Chin Up", "Doorway Row"],
  },
  hpull2: {
    gym: ["Bent Over One Arm Row", "T Bar Row", "Seated Row", "Bent Over Row"],
    barbell: ["Inverted Row", "Pendlay Row", "Bent Over Row"],
    dumbbell: ["Incline Row", "Bent Over Row, Dumbbell", "Bent Over One Arm Row"],
    bodyweight: ["Inverted Row", "Seated Row, Band", "Chin Up", "Doorway Row"],
  },
  vpull: {
    gym: ["Lat Pulldown", "!Pull Up", "!Chin Up"],
    barbell: ["Pull Up", "Chin Up"],
    dumbbell: ["Pullover", "Incline Row"],
    bodyweight: ["Pull Up", "Chin Up", "Seated Row, Band", "Doorway Row"],
  },
  sidedelt: {
    gym: ["Lateral Raise", "Lateral Raise, Cable"],
    barbell: ["Upright Row, Barbell"],
    dumbbell: ["Lateral Raise"],
    bodyweight: ["Lateral Raise, Band"],
  },
  reardelt: {
    gym: ["Reverse Fly", "Reverse Fly, Leverage Machine"],
    barbell: ["Band Pull Apart"],
    dumbbell: ["Reverse Fly"],
    bodyweight: ["Band Pull Apart", "Prone Y Raise"],
  },
  biceps: {
    gym: ["Bicep Curl", "Incline Curl", "Hammer Curl", "Preacher Curl"],
    barbell: ["Bicep Curl, Barbell", "Reverse Curl, Barbell", "Chin Up"],
    dumbbell: ["Bicep Curl", "Hammer Curl", "Incline Curl", "Concentration Curl"],
    bodyweight: ["Chin Up", "Bicep Curl, Band"],
  },
  triceps: {
    gym: ["Triceps Pushdown", "Triceps Extension", "Skullcrusher"],
    barbell: ["Skullcrusher, Barbell", "Bench Press Close Grip", "Diamond Push Up"],
    dumbbell: ["Triceps Extension", "Skullcrusher, Dumbbell", "Diamond Push Up"],
    bodyweight: ["Diamond Push Up", "Triceps Pushdown, Band", "Bench Dip"],
  },
  calves: {
    gym: ["Standing Calf Raise, Leverage Machine", "Seated Calf Raise, Leverage Machine", "Standing Calf Raise"],
    barbell: ["Standing Calf Raise, Barbell", "Standing Calf Raise, Bodyweight"],
    dumbbell: ["Standing Calf Raise", "Seated Calf Raise, Dumbbell"],
    bodyweight: ["Standing Calf Raise, Bodyweight"],
  },
  core: {
    gym: ["Cable Crunch", "Hanging Knee Raise", "Reverse Crunch", "Crunch"],
    barbell: ["Hanging Knee Raise", "Reverse Crunch", "Crunch"],
    dumbbell: ["Reverse Crunch", "Crunch", "Dead Bug", "Bicycle Crunch"],
    bodyweight: ["Hanging Knee Raise", "Reverse Crunch", "Crunch", "Dead Bug"],
  },
};

export const ALL_KIT: Kit[] = ["barbell", "dumbbells", "bench", "pullupbar", "bands", "machines"];

export function canDo(name: string, kit: readonly Kit[]): boolean {
  const ex = EX[name];
  return !!ex && ex.needs.every((k) => kit.includes(k));
}

/** The Chalk Up profile whose preferences fit a kit best. */
export function profileFor(kit: readonly Kit[]): Profile {
  if (kit.includes("machines")) return "gym";
  if (kit.includes("barbell")) return "barbell";
  if (kit.includes("dumbbells")) return "dumbbell";
  return "bodyweight";
}

export type Candidate = { name: string; harder: boolean };

/**
 * Exercises that can fill a slot with this kit, best first: the closest profile's own
 * list, then anything else from the other profiles that the kit allows.
 */
export function candidates(slot: Slot, kit: readonly Kit[]): Candidate[] {
  const first = profileFor(kit);
  const order = [first, ...PROFILES.filter((p) => p !== first)];
  const seen = new Set<string>();
  const out: Candidate[] = [];
  for (const p of order) {
    for (const raw of SLOTS[slot][p]) {
      const name = raw.replace(/^!/, "");
      if (seen.has(name)) continue;
      seen.add(name);
      if (canDo(name, kit)) out.push({ name, harder: raw.startsWith("!") });
    }
  }
  return out;
}

export const SLOT_NAMES = Object.keys(SLOTS) as Slot[];
