"use client";

import { useParams } from "next/navigation";

import { getAdminEvaluation } from "@/lib/api";
import { useAsyncData } from "@/lib/use-async-data";

import { BackLink } from "../../../../parcours/back-link";
import parcoursStyles from "../../../../parcours/parcours.module.css";
import styles from "../../../admin.module.css";
import { ModuleAdminHeader } from "../module-admin-header";
import { ExerciseForm } from "./exercise-form";
import { QuizForm } from "./quiz-form";

/**
 * Edition du quiz et de l'exercice d'un module (issue #91). Pas d'ecran equivalent dans
 * mes-guides/prototype.html : meme shell, memes cartes et memes champs que les ecrans 7-8.
 * Sur grand ecran, le quiz (long) et l'exercice (court) sont cote a cote.
 */
export default function AdminModuleEvaluationPage() {
  const { id } = useParams<{ id: string }>();
  const { data: evaluation, error } = useAsyncData(
    () => getAdminEvaluation(id),
    [id],
    "Impossible de charger le quiz et l'exercice pour le moment.",
  );

  return (
    <>
      <BackLink href="/admin/modules" label="Retour à la liste admin" />

      {error && <p className={parcoursStyles.error}>{error}</p>}
      {!error && evaluation === undefined && <p className={parcoursStyles.empty}>Chargement...</p>}

      {evaluation && (
        <>
          <ModuleAdminHeader moduleId={id} moduleTitle={evaluation.module.title} section="evaluation" />
          <p className={styles.lede}>
            Les champs marqués * sont obligatoires. Le quiz et l&apos;exercice s&apos;enregistrent séparément.
          </p>

          <div className={styles.evaluationGrid}>
            <QuizForm moduleId={id} initial={evaluation.quiz} />
            <ExerciseForm moduleId={id} initial={evaluation.exercise} />
          </div>
        </>
      )}
    </>
  );
}
