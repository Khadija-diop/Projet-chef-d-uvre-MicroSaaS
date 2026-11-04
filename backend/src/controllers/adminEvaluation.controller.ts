import type { Request, Response } from "express";

import { asyncHandler } from "../middlewares/asyncHandler.js";
import type { ExerciseInput, QuizInput } from "../schemas/evaluation.schema.js";
import {
  getEvaluationForAdmin,
  saveExerciseAsAdmin,
  saveQuizAsAdmin,
} from "../services/adminEvaluation.service.js";

export const getAdminEvaluation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  res.json(await getEvaluationForAdmin(id));
});

export const putAdminQuiz = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  res.json(await saveQuizAsAdmin(id, req.body as QuizInput));
});

export const putAdminExercise = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params as { id: string };
  res.json(await saveExerciseAsAdmin(id, req.body as ExerciseInput));
});
