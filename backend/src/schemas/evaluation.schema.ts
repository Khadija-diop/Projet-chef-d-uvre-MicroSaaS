import { z } from "zod";

// --- Administration du quiz et de l'exercice d'un module ---

export const MAX_QUIZ_QUESTIONS = 20;
export const MIN_QUESTION_CHOICES = 2;
export const MAX_QUESTION_CHOICES = 6;

export const exerciseSchema = z.strictObject({
  prompt: z
    .string("L'enonce est obligatoire")
    .trim()
    .min(1, "L'enonce est obligatoire")
    .max(4000, "Enonce trop long (4 000 caracteres maximum)"),
  modelAnswer: z
    .string("La reponse modele est obligatoire")
    .trim()
    .min(1, "La reponse modele est obligatoire")
    .max(8000, "Reponse modele trop longue (8 000 caracteres maximum)"),
});

const choiceSchema = z.strictObject({
  label: z
    .string("Le libelle du choix est obligatoire")
    .trim()
    .min(1, "Le libelle du choix est obligatoire")
    .max(300, "Libelle de choix trop long (300 caracteres maximum)"),
  isCorrect: z.boolean("Indiquer si le choix est correct"),
});

const questionSchema = z.strictObject({
  prompt: z
    .string("L'intitule de la question est obligatoire")
    .trim()
    .min(1, "L'intitule de la question est obligatoire")
    .max(500, "Intitule de question trop long (500 caracteres maximum)"),
  choices: z
    .array(choiceSchema, "Les choix sont obligatoires")
    .min(MIN_QUESTION_CHOICES, `Chaque question doit avoir au moins ${MIN_QUESTION_CHOICES} choix`)
    .max(MAX_QUESTION_CHOICES, `Chaque question a au plus ${MAX_QUESTION_CHOICES} choix`),
});

// Le quiz est envoye en entier (questions + choix) et remplace le precedent : l'ordre
// d'affichage se deduit de la position dans les tableaux.
export const quizSchema = z
  .strictObject({
    questions: z
      .array(questionSchema, "Les questions sont obligatoires")
      .min(1, "Le quiz doit avoir au moins une question")
      .max(MAX_QUIZ_QUESTIONS, `Le quiz a au plus ${MAX_QUIZ_QUESTIONS} questions`),
  })
  .superRefine(({ questions }, context) => {
    // La correction (quiz.service) suppose exactement une bonne reponse par question.
    questions.forEach((question, index) => {
      const correctCount = question.choices.filter((choice) => choice.isCorrect).length;
      if (correctCount !== 1) {
        context.addIssue({
          code: "custom",
          path: ["questions", index, "choices"],
          message: `Question ${index + 1} : il faut exactement une bonne reponse`,
        });
      }
    });
  });

export type ExerciseInput = z.infer<typeof exerciseSchema>;
export type QuizInput = z.infer<typeof quizSchema>;
