import { fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  type AdminEvaluation,
  type AdminQuiz,
  getAdminEvaluation,
  getCurrentUser,
  saveAdminExercise,
  saveAdminQuiz,
} from "@/lib/api";

import AdminModuleEvaluationPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "module-1" }),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  getAdminEvaluation: vi.fn(),
  saveAdminQuiz: vi.fn(),
  saveAdminExercise: vi.fn(),
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const getAdminEvaluationMock = vi.mocked(getAdminEvaluation);
const saveAdminQuizMock = vi.mocked(saveAdminQuiz);
const saveAdminExerciseMock = vi.mocked(saveAdminExercise);

const quiz: AdminQuiz = {
  id: "quiz-1",
  questions: [
    {
      id: "question-1",
      prompt: "Que fait git commit ?",
      displayOrder: 1,
      choices: [
        { id: "choice-1", label: "Enregistre un instantane", isCorrect: true, displayOrder: 1 },
        { id: "choice-2", label: "Supprime le depot", isCorrect: false, displayOrder: 2 },
      ],
    },
  ],
};

function evaluationWith(overrides: Partial<AdminEvaluation> = {}): AdminEvaluation {
  return {
    module: { id: "module-1", title: "Git essentiel" },
    quiz,
    exercise: { id: "exercise-1", prompt: "Ecris un commit", modelAnswer: "git commit -m 'feat: ...'" },
    ...overrides,
  };
}

function questionFieldset(number: number) {
  return screen.getByRole("group", { name: `Question ${number}` });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-admin", email: "admin@example.com", role: "admin" });
});

describe("Page quiz et exercice d'un module (admin)", () => {
  it("pre-remplit le quiz, sa bonne reponse et l'exercice", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith());

    render(<AdminModuleEvaluationPage />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Quiz & exercice : Git essentiel" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Intitulé de la question 1 *")).toHaveValue("Que fait git commit ?");
    expect(screen.getByLabelText("Choix 1 de la question 1")).toHaveValue("Enregistre un instantane");
    expect(screen.getByLabelText("Choix 1 de la question 1 : bonne réponse")).toBeChecked();
    expect(screen.getByLabelText("Choix 2 de la question 1 : bonne réponse")).not.toBeChecked();
    expect(screen.getByLabelText("Énoncé *")).toHaveValue("Ecris un commit");
    expect(screen.getByLabelText("Réponse modèle *")).toHaveValue("git commit -m 'feat: ...'");
  });

  it("propose une premiere question vide quand le module n'a ni quiz ni exercice", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith({ quiz: null, exercise: null }));

    render(<AdminModuleEvaluationPage />);

    expect(await screen.findByText("Ce module n'a pas encore de quiz.")).toBeInTheDocument();
    expect(screen.getByText("Ce module n'a pas encore d'exercice.")).toBeInTheDocument();
    expect(screen.getByLabelText("Intitulé de la question 1 *")).toHaveValue("");
    expect(within(questionFieldset(1)).getAllByRole("radio")).toHaveLength(2);
    // Minimum 2 choix et 1 question : on ne peut pas descendre en dessous
    expect(screen.getByRole("button", { name: "Retirer le choix 1 de la question 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Supprimer la question 1" })).toBeDisabled();
  });

  it("ajoute une question, change la bonne reponse et envoie le quiz entier", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith());
    saveAdminQuizMock.mockImplementation(async (_moduleId, input) => ({
      id: "quiz-1",
      questions: input.questions.map((question, questionIndex) => ({
        id: `saved-${questionIndex}`,
        prompt: question.prompt,
        displayOrder: questionIndex + 1,
        choices: question.choices.map((choice, choiceIndex) => ({
          id: `saved-${questionIndex}-${choiceIndex}`,
          ...choice,
          displayOrder: choiceIndex + 1,
        })),
      })),
    }));

    render(<AdminModuleEvaluationPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Ajouter une question/ }));
    fireEvent.change(screen.getByLabelText("Intitulé de la question 2 *"), {
      target: { value: "Que fait git push ?" },
    });
    fireEvent.change(screen.getByLabelText("Choix 1 de la question 2"), { target: { value: "Supprime la branche" } });
    fireEvent.change(screen.getByLabelText("Choix 2 de la question 2"), {
      target: { value: "Envoie les commits au depot distant" },
    });
    fireEvent.click(screen.getByLabelText("Choix 2 de la question 2 : bonne réponse"));
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer le quiz" }));

    expect(await screen.findByText("Quiz enregistré.")).toBeInTheDocument();
    expect(saveAdminQuizMock).toHaveBeenCalledWith("module-1", {
      questions: [
        {
          prompt: "Que fait git commit ?",
          choices: [
            { label: "Enregistre un instantane", isCorrect: true },
            { label: "Supprime le depot", isCorrect: false },
          ],
        },
        {
          prompt: "Que fait git push ?",
          choices: [
            { label: "Supprime la branche", isCorrect: false },
            { label: "Envoie les commits au depot distant", isCorrect: true },
          ],
        },
      ],
    });
  });

  it("retirer la bonne reponse en designe une autre, pour en garder exactement une", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith());

    render(<AdminModuleEvaluationPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Ajouter un choix" }));
    fireEvent.click(screen.getByRole("button", { name: "Retirer le choix 1 de la question 1" }));

    const radios = within(questionFieldset(1)).getAllByRole("radio");
    expect(radios).toHaveLength(2);
    expect(radios[0]).toBeChecked();
    expect(screen.getByLabelText("Choix 1 de la question 1")).toHaveValue("Supprime le depot");
  });

  it("affiche le refus de l'API sur le quiz sans perdre la saisie", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith());
    saveAdminQuizMock.mockRejectedValue(new Error("Question 1 : il faut exactement une bonne reponse"));

    render(<AdminModuleEvaluationPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Enregistrer le quiz" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Question 1 : il faut exactement une bonne reponse");
    expect(screen.getByLabelText("Intitulé de la question 1 *")).toHaveValue("Que fait git commit ?");
  });

  it("enregistre l'exercice independamment du quiz", async () => {
    getAdminEvaluationMock.mockResolvedValue(evaluationWith({ exercise: null }));
    saveAdminExerciseMock.mockResolvedValue({ id: "exercise-1", prompt: "Cree une branche", modelAnswer: "git switch -c feature" });

    render(<AdminModuleEvaluationPage />);

    fireEvent.change(await screen.findByLabelText("Énoncé *"), { target: { value: "Cree une branche" } });
    fireEvent.change(screen.getByLabelText("Réponse modèle *"), { target: { value: "git switch -c feature" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer l'exercice" }));

    expect(await screen.findByText("Exercice enregistré.")).toBeInTheDocument();
    expect(saveAdminExerciseMock).toHaveBeenCalledWith("module-1", {
      prompt: "Cree une branche",
      modelAnswer: "git switch -c feature",
    });
    expect(saveAdminQuizMock).not.toHaveBeenCalled();
  });

  it("affiche l'erreur de chargement", async () => {
    getAdminEvaluationMock.mockRejectedValue(new Error("Module introuvable"));

    render(<AdminModuleEvaluationPage />);

    expect(await screen.findByText("Module introuvable")).toBeInTheDocument();
  });
});
