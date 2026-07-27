import { db, ensureHamstringProtocol } from "../db";
import type { Exercise } from "../db/schema";

export interface HamstringStageConfig {
  stage: number;
  titleEn: string;
  titleRu: string;
  descriptionEn: string;
  descriptionRu: string;
  /** exact Exercise.nameEn values that belong to this stage */
  matchNames: string[];
}

export const HAMSTRING_STAGES: HamstringStageConfig[] = [
  {
    stage: 1,
    titleEn: "Isometrics & Activation",
    titleRu: "Изометрия и активация",
    descriptionEn:
      "Weeks 1-2: supine hamstring bridges, 90° isometric holds, and the Extender (3x12, controlled). Builds tolerance with minimal strain.",
    descriptionRu: "Недели 1-2: мостик лёжа, изометрия под 90°, Extender (3x12, подконтрольно). Минимальная нагрузка.",
    matchNames: ["Bodyweight Glute Bridge", "Hamstring 'Extender' Isometric (Askling)"],
  },
  {
    stage: 2,
    titleEn: "Hip-hinge Loading",
    titleRu: "Тазобедренный шарнир (нагрузка)",
    descriptionEn:
      "Light Romanian deadlift, single-leg bridges, the Diver. The key hamstring hypertrophy driver — load increases only when the previous load is pain-free.",
    descriptionRu: "Лёгкая румынская тяга, 'Diver'. Основной драйвер гипертрофии — увеличивайте нагрузку только без боли.",
    matchNames: ["Romanian Deadlift (light-moderate)", "The Diver (Askling hip-hinge)", "Seated/Lying Leg Curl (→ Nordic eccentrics)"],
  },
  {
    stage: 3,
    titleEn: "Eccentric Loading",
    titleRu: "Эксцентрическая нагрузка",
    descriptionEn: "The Glider and slow Nordic curl eccentrics. Lower under control, assist back up.",
    descriptionRu: "Glider и медленная эксцентрика Nordic curl. Опускание подконтрольно, подъём с помощью.",
    matchNames: ["Nordic Curl Eccentric / Glider"],
  },
  {
    stage: 4,
    titleEn: "Higher-speed / Running Integration",
    titleRu: "Скорость / интеграция бега",
    descriptionEn: "Only once eccentric strength is solid. Progress running speed in ~10% steps.",
    descriptionRu: "Только после уверенной эксцентрической силы. Увеличивайте скорость бега шагами ~10%.",
    matchNames: ["Easy Zone 2 Run"],
  },
];

export async function getStageExercises(stage: number): Promise<Exercise[]> {
  const config = HAMSTRING_STAGES.find((s) => s.stage === stage);
  if (!config) return [];
  const all = await db.exercises.toArray();
  return all.filter((e) => config.matchNames.includes(e.nameEn));
}

export async function confirmStagePainFree(stage: number): Promise<void> {
  const state = await ensureHamstringProtocol();
  await db.hamstringProtocol.update("current", {
    stageConfirmations: { ...state.stageConfirmations, [stage]: true },
    flagged: false,
  });
}

export async function advanceHamstringStage(): Promise<void> {
  const state = await ensureHamstringProtocol();
  if (state.flagged || !state.stageConfirmations[state.currentStage]) return;
  if (state.currentStage >= HAMSTRING_STAGES.length) return;
  await db.hamstringProtocol.update("current", { currentStage: state.currentStage + 1 });
}

export function isHamstringExercise(exercise: Pick<Exercise, "muscleGroup" | "nameEn" | "hamstringCaution">): boolean {
  return (
    exercise.muscleGroup === "hamstrings" ||
    exercise.hamstringCaution === true ||
    HAMSTRING_STAGES.some((s) => s.matchNames.includes(exercise.nameEn))
  );
}

/** Called when a set is marked with a pain flag; auto-unclears the current stage if the exercise is hamstring-related. */
export async function flagPainOnSet(exerciseId: number): Promise<void> {
  const exercise = await db.exercises.get(exerciseId);
  if (!exercise || !isHamstringExercise(exercise)) return;

  const state = await ensureHamstringProtocol();
  await db.hamstringProtocol.update("current", {
    flagged: true,
    flagNote: `Pain/cramp noted on ${exercise.nameEn}`,
    stageConfirmations: { ...state.stageConfirmations, [state.currentStage]: false },
  });
}
