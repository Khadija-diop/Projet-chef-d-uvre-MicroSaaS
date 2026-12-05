import type { Exercise } from "@prisma/client";

import { AppError } from "../middlewares/errors.js";
import { findExerciseForAdmin, upsertExercise } from "../repositories/exercise.repository.js";
import { findModuleTitle, moduleExists } from "../repositories/module.repository.js";
import { findQuizForAdmin, replaceQuiz } from "../repositories/quiz.repository.js";
import type { ExerciseInput, QuizInput } from "../schemas/evaluation.schema.js";

type AdminQuiz = NonNullable<Awaited<ReturnType<typeof findQuizForAdmin>>>;

/** Vue admin du quiz : contrairement a la route publique, expose `isCorrect`. */
function toAdminQuiz(quiz: AdminQuiz) {
  return {
    id: quiz.id,
    questions: quiz.questions.map((question) => ({
      id: question.id,
      prompt: question.prompt,
      displayOrder: question.displayOrder,
      choices: question.choices.map((choice) => ({
        id: choice.id,
        label: choice.label,
        isCorrect: choice.isCorrect,
        displayOrder: choice.displayOrder,
      })),
    })),
  };
}

function toAdminExercise(exercise: Exercise) {
  return { id: exercise.id, prompt: exercise.prompt, modelAnswer: exercise.modelAnswer };
}

async function assertModuleExists(moduleId: string) {
  if (!(await moduleExists(moduleId))) {
    throw new AppError(404, "Module introuvable");
  }
}

/**
 * Tout ce que l'ecran d'edition affiche, en une seule reponse : le titre du module,
 * son quiz et son exercice (`null` tant qu'ils n'existent pas).
 */
export async function getEvaluationForAdmin(moduleId: string) {
  const module = await findModuleTitle(moduleId);
  if (!module) {
    throw new AppError(404, "Module introuvable");
  }

  const [quiz, exercise] = await Promise.all([findQuizForAdmin(moduleId), findExerciseForAdmin(moduleId)]);

  return {
    module,
    quiz: quiz ? toAdminQuiz(quiz) : null,
    exercise: exercise ? toAdminExercise(exercise) : null,
  };
}

export async function saveQuizAsAdmin(moduleId: string, input: QuizInput) {
  await assertModuleExists(moduleId);
  return toAdminQuiz(await replaceQuiz(moduleId, input.questions));
}

export async function saveExerciseAsAdmin(moduleId: string, input: ExerciseInput) {
  await assertModuleExists(moduleId);
  return toAdminExercise(await upsertExercise(moduleId, input));
}
