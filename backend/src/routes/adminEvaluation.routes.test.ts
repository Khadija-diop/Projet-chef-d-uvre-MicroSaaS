import type { Exercise, Prisma } from "@prisma/client";
import argon2 from "argon2";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as exerciseRepository from "../repositories/exercise.repository.js";
import * as moduleRepository from "../repositories/module.repository.js";
import * as quizRepository from "../repositories/quiz.repository.js";
import * as userRepository from "../repositories/user.repository.js";
import { app } from "../app.js";

vi.mock("../repositories/exercise.repository.js");
vi.mock("../repositories/module.repository.js");
vi.mock("../repositories/quiz.repository.js");
vi.mock("../repositories/user.repository.js");

const mockedExerciseRepo = vi.mocked(exerciseRepository);
const mockedModuleRepo = vi.mocked(moduleRepository);
const mockedQuizRepo = vi.mocked(quizRepository);
const mockedUserRepo = vi.mocked(userRepository);

type UserWithRole = Prisma.UserGetPayload<{ include: { role: true } }>;
type QuizWithQuestions = Prisma.QuizGetPayload<{ include: { questions: { include: { choices: true } } } }>;

const moduleId = "11111111-1111-4111-8111-111111111111";
const basePath = `/api/admin/modules/${moduleId}`;

function fakeUser(roleCode: "admin" | "learner", passwordHash: string): UserWithRole {
  return {
    id: `user-${roleCode}`,
    email: `${roleCode}@example.com`,
    passwordHash,
    roleId: `role-${roleCode}`,
    role: { id: `role-${roleCode}`, code: roleCode, libelle: roleCode, description: null },
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

const fakeExercise: Exercise = {
  id: "exercise-1",
  moduleId,
  prompt: "Ecris un commit",
  modelAnswer: "git commit -m 'feat: ...'",
  createdAt: new Date(),
};

const fakeQuiz: QuizWithQuestions = {
  id: "quiz-1",
  moduleId,
  createdAt: new Date(),
  questions: [
    {
      id: "question-1",
      quizId: "quiz-1",
      prompt: "Que fait git commit ?",
      displayOrder: 1,
      choices: [
        { id: "choice-1", questionId: "question-1", label: "Enregistre un instantane", isCorrect: true, displayOrder: 1 },
        { id: "choice-2", questionId: "question-1", label: "Supprime le depot", isCorrect: false, displayOrder: 2 },
      ],
    },
  ],
};

const validQuiz = {
  questions: [
    {
      prompt: "Que fait git commit ?",
      choices: [
        { label: "Enregistre un instantane", isCorrect: true },
        { label: "Supprime le depot", isCorrect: false },
      ],
    },
  ],
};

async function loginAs(roleCode: "admin" | "learner") {
  const passwordHash = await argon2.hash("password123");
  mockedUserRepo.findUserByEmail.mockResolvedValue(fakeUser(roleCode, passwordHash));

  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: `${roleCode}@example.com`, password: "password123" });
  return agent;
}

// Une session par role pour tout le fichier (limite de 10 connexions par fenetre).
let adminAgent: Awaited<ReturnType<typeof loginAs>>;
let learnerAgent: Awaited<ReturnType<typeof loginAs>>;

beforeAll(async () => {
  adminAgent = await loginAs("admin");
  learnerAgent = await loginAs("learner");
});

beforeEach(() => {
  vi.clearAllMocks();
  mockedModuleRepo.moduleExists.mockResolvedValue(true);
  mockedModuleRepo.findModuleTitle.mockResolvedValue({ id: moduleId, title: "Git essentiel" });
});

describe("controle d'acces quiz / exercice admin", () => {
  it("renvoie 401 sans session", async () => {
    const response = await request(app).get(`${basePath}/evaluation`);

    expect(response.status).toBe(401);
  });

  it("renvoie 403 pour un compte apprenant, en lecture comme en ecriture", async () => {
    const read = await learnerAgent.get(`${basePath}/evaluation`);
    const quiz = await learnerAgent.put(`${basePath}/quiz`).send(validQuiz);
    const exercise = await learnerAgent.put(`${basePath}/exercise`).send({ prompt: "x", modelAnswer: "y" });

    expect([read.status, quiz.status, exercise.status]).toEqual([403, 403, 403]);
    expect(mockedQuizRepo.replaceQuiz).not.toHaveBeenCalled();
    expect(mockedExerciseRepo.upsertExercise).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/modules/:id/evaluation", () => {
  it("renvoie le quiz avec les bonnes reponses et l'exercice avec sa reponse modele", async () => {
    mockedQuizRepo.findQuizForAdmin.mockResolvedValue(fakeQuiz);
    mockedExerciseRepo.findExerciseForAdmin.mockResolvedValue(fakeExercise);

    const response = await adminAgent.get(`${basePath}/evaluation`);

    expect(response.status).toBe(200);
    expect(response.body.exercise).toEqual({
      id: "exercise-1",
      prompt: "Ecris un commit",
      modelAnswer: "git commit -m 'feat: ...'",
    });
    expect(response.body.quiz.questions[0].choices).toEqual([
      { id: "choice-1", label: "Enregistre un instantane", isCorrect: true, displayOrder: 1 },
      { id: "choice-2", label: "Supprime le depot", isCorrect: false, displayOrder: 2 },
    ]);
  });

  it("renvoie null pour un quiz ou un exercice pas encore cree", async () => {
    mockedQuizRepo.findQuizForAdmin.mockResolvedValue(null);
    mockedExerciseRepo.findExerciseForAdmin.mockResolvedValue(null);

    const response = await adminAgent.get(`${basePath}/evaluation`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ module: { id: moduleId, title: "Git essentiel" }, quiz: null, exercise: null });
  });

  it("renvoie 404 si le module n'existe pas", async () => {
    mockedModuleRepo.findModuleTitle.mockResolvedValue(null);

    const response = await adminAgent.get(`${basePath}/evaluation`);

    expect(response.status).toBe(404);
    expect(mockedQuizRepo.findQuizForAdmin).not.toHaveBeenCalled();
  });

  it("renvoie 400 si l'identifiant n'est pas un UUID", async () => {
    const response = await adminAgent.get("/api/admin/modules/pas-un-uuid/evaluation");

    expect(response.status).toBe(400);
    expect(mockedModuleRepo.findModuleTitle).not.toHaveBeenCalled();
  });
});

describe("PUT /api/admin/modules/:id/exercise", () => {
  it("cree ou met a jour l'exercice", async () => {
    mockedExerciseRepo.upsertExercise.mockResolvedValue(fakeExercise);

    const response = await adminAgent
      .put(`${basePath}/exercise`)
      .send({ prompt: "  Ecris un commit  ", modelAnswer: "git commit -m 'feat: ...'" });

    expect(response.status).toBe(200);
    expect(mockedExerciseRepo.upsertExercise).toHaveBeenCalledWith(moduleId, {
      prompt: "Ecris un commit",
      modelAnswer: "git commit -m 'feat: ...'",
    });
    expect(response.body).toMatchObject({ id: "exercise-1", prompt: "Ecris un commit" });
  });

  it("refuse un enonce ou une reponse modele vide", async () => {
    const response = await adminAgent.put(`${basePath}/exercise`).send({ prompt: " ", modelAnswer: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/enonce est obligatoire/);
    expect(response.body.error).toMatch(/reponse modele est obligatoire/);
    expect(mockedExerciseRepo.upsertExercise).not.toHaveBeenCalled();
  });

  it("renvoie 404 si le module n'existe pas", async () => {
    mockedModuleRepo.moduleExists.mockResolvedValue(false);

    const response = await adminAgent.put(`${basePath}/exercise`).send({ prompt: "x", modelAnswer: "y" });

    expect(response.status).toBe(404);
    expect(mockedExerciseRepo.upsertExercise).not.toHaveBeenCalled();
  });
});

describe("PUT /api/admin/modules/:id/quiz", () => {
  it("remplace le quiz entier et renvoie la version enregistree", async () => {
    mockedQuizRepo.replaceQuiz.mockResolvedValue(fakeQuiz);

    const response = await adminAgent.put(`${basePath}/quiz`).send(validQuiz);

    expect(response.status).toBe(200);
    expect(mockedQuizRepo.replaceQuiz).toHaveBeenCalledWith(moduleId, validQuiz.questions);
    expect(response.body.questions).toHaveLength(1);
    expect(response.body.questions[0].choices[0]).toMatchObject({ label: "Enregistre un instantane", isCorrect: true });
  });

  it.each([
    ["aucune bonne reponse", [false, false]],
    ["deux bonnes reponses", [true, true]],
  ])("refuse une question avec %s", async (_case, flags) => {
    const response = await adminAgent.put(`${basePath}/quiz`).send({
      questions: [
        validQuiz.questions[0],
        {
          prompt: "Que fait git push ?",
          choices: flags.map((isCorrect, index) => ({ label: `Choix ${index + 1}`, isCorrect })),
        },
      ],
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Question 2 : il faut exactement une bonne reponse");
    expect(mockedQuizRepo.replaceQuiz).not.toHaveBeenCalled();
  });

  it("refuse une question avec un seul choix", async () => {
    const response = await adminAgent.put(`${basePath}/quiz`).send({
      questions: [{ prompt: "Question", choices: [{ label: "Seul choix", isCorrect: true }] }],
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/au moins 2 choix/);
  });

  it("refuse un quiz sans question", async () => {
    const response = await adminAgent.put(`${basePath}/quiz`).send({ questions: [] });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/au moins une question/);
  });

  it("refuse les champs inconnus (ex. identifiant de choix force)", async () => {
    const response = await adminAgent.put(`${basePath}/quiz`).send({
      questions: [
        {
          prompt: "Question",
          choices: [
            { id: "choice-1", label: "A", isCorrect: true },
            { label: "B", isCorrect: false },
          ],
        },
      ],
    });

    expect(response.status).toBe(400);
    expect(mockedQuizRepo.replaceQuiz).not.toHaveBeenCalled();
  });

  it("renvoie 404 si le module n'existe pas", async () => {
    mockedModuleRepo.moduleExists.mockResolvedValue(false);

    const response = await adminAgent.put(`${basePath}/quiz`).send(validQuiz);

    expect(response.status).toBe(404);
    expect(mockedQuizRepo.replaceQuiz).not.toHaveBeenCalled();
  });
});
