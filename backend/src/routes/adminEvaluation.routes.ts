import { Router } from "express";

import {
  getAdminEvaluation,
  putAdminExercise,
  putAdminQuiz,
} from "../controllers/adminEvaluation.controller.js";
import { validate } from "../middlewares/validate.js";
import { exerciseSchema, quizSchema } from "../schemas/evaluation.schema.js";
import { moduleIdParamsSchema } from "../schemas/module.schema.js";

// Monte sous /api/admin/modules/:id : requireAuth + requireAdmin sont appliques par
// adminRouter, mergeParams donne acces au :id du module.
// PUT car le quiz et l'exercice sont envoyes en entier et remplacent l'existant.
// Pas de suppression : elle effacerait en cascade les tentatives et reponses des apprenant·es.
export const adminEvaluationRouter = Router({ mergeParams: true });

const validModuleId = validate(moduleIdParamsSchema, "params");

adminEvaluationRouter.get("/evaluation", validModuleId, getAdminEvaluation);
adminEvaluationRouter.put("/quiz", validModuleId, validate(quizSchema, "body"), putAdminQuiz);
adminEvaluationRouter.put("/exercise", validModuleId, validate(exerciseSchema, "body"), putAdminExercise);
