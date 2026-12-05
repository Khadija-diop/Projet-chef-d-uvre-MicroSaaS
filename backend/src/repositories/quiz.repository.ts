import type { Prisma } from "@prisma/client";

import { prisma } from "./prismaClient.js";

export function findQuizByModuleId(moduleId: string) {
  return prisma.quiz.findFirst({
    where: { moduleId, module: { publicationStatus: "published" } },
    include: {
      questions: {
        orderBy: { displayOrder: "asc" },
        include: { choices: { orderBy: { displayOrder: "asc" } } },
      },
    },
  });
}

export function createQuizAttempt(userId: string, quizId: string, score: number, totalCount: number) {
  return prisma.quizAttempt.create({
    data: { userId, quizId, score, totalCount },
  });
}

export function findQuizAttemptsByUserId(userId: string) {
  return prisma.quizAttempt.findMany({
    where: { userId },
    select: { quiz: { select: { moduleId: true } } },
  });
}

// --- Administration : tous statuts de publication confondus ---

const quizWithQuestions = {
  questions: {
    orderBy: { displayOrder: "asc" },
    include: { choices: { orderBy: { displayOrder: "asc" } } },
  },
} satisfies Prisma.QuizInclude;

type QuestionData = { prompt: string; choices: Array<{ label: string; isCorrect: boolean }> };

export function findQuizForAdmin(moduleId: string) {
  return prisma.quiz.findUnique({ where: { moduleId }, include: quizWithQuestions });
}

/**
 * Remplace toutes les questions (et leurs choix) du quiz du module, en le creant au besoin.
 * La ligne `quizzes` est conservee : les tentatives deja enregistrees (quiz_attempts, qui ne
 * referencent que le quiz) survivent a la modification. Ecriture imbriquee unique, donc
 * executee par Prisma dans une seule transaction : jamais de quiz a moitie remplace.
 */
export function replaceQuiz(moduleId: string, questions: QuestionData[]) {
  const create = questions.map((question, questionIndex) => ({
    prompt: question.prompt,
    displayOrder: questionIndex + 1,
    choices: {
      create: question.choices.map((choice, choiceIndex) => ({
        label: choice.label,
        isCorrect: choice.isCorrect,
        displayOrder: choiceIndex + 1,
      })),
    },
  }));

  return prisma.quiz.upsert({
    where: { moduleId },
    create: { module: { connect: { id: moduleId } }, questions: { create } },
    update: { questions: { deleteMany: {}, create } },
    include: quizWithQuestions,
  });
}
