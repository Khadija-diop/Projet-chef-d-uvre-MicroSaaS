import { prisma } from "./prismaClient.js";

export function findExerciseByModuleId(moduleId: string) {
  return prisma.exercise.findFirst({
    where: { moduleId, module: { publicationStatus: "published" } },
  });
}

export function findExerciseCompletion(userId: string, exerciseId: string) {
  return prisma.exerciseCompletion.findUnique({
    where: { userId_exerciseId: { userId, exerciseId } },
  });
}

export function upsertExerciseCompletion(userId: string, exerciseId: string, submittedAnswer: string) {
  return prisma.exerciseCompletion.upsert({
    where: { userId_exerciseId: { userId, exerciseId } },
    update: { submittedAnswer, completedAt: new Date() },
    create: { userId, exerciseId, submittedAnswer },
  });
}

export function findExerciseCompletionsByUserId(userId: string) {
  return prisma.exerciseCompletion.findMany({
    where: { userId },
    select: { exercise: { select: { moduleId: true } } },
  });
}

// --- Administration : tous statuts de publication confondus ---

export function findExerciseForAdmin(moduleId: string) {
  return prisma.exercise.findUnique({ where: { moduleId } });
}

/** Met a jour l'exercice en place (les reponses deja soumises sont conservees) ou le cree. */
export function upsertExercise(moduleId: string, data: { prompt: string; modelAnswer: string }) {
  return prisma.exercise.upsert({
    where: { moduleId },
    create: { ...data, module: { connect: { id: moduleId } } },
    update: data,
  });
}
