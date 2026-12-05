"use client";

import { type FormEvent, useState } from "react";

import { type AdminExercise, saveAdminExercise } from "@/lib/api";
import { errorMessage } from "@/lib/error-message";
import { announce } from "@/lib/announce";

import parcoursStyles from "../../../../parcours/parcours.module.css";
import styles from "../../../admin.module.css";

type ExerciseFormProps = {
  moduleId: string;
  initial: AdminExercise | null;
};

export function ExerciseForm({ moduleId, initial }: ExerciseFormProps) {
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [modelAnswer, setModelAnswer] = useState(initial?.modelAnswer ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setIsSubmitting(true);

    try {
      const exercise = await saveAdminExercise(moduleId, { prompt, modelAnswer });
      setPrompt(exercise.prompt);
      setModelAnswer(exercise.modelAnswer);
      setSaved(true);
      announce("Exercice enregistré.");
    } catch (caughtError) {
      setError(
        errorMessage(caughtError, "L'enregistrement a échoué."),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="exercise-title">
      <h2 id="exercise-title">Exercice pratique</h2>
      <p className={styles.lede}>
        {initial ? "Les réponses déjà soumises par les apprenant·es sont conservées." : "Ce module n'a pas encore d'exercice."}
      </p>

      <form onSubmit={handleSubmit}>
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}

        <div className={styles.field}>
          <label htmlFor="exercise-prompt">Énoncé *</label>
          <textarea
            id="exercise-prompt"
            rows={4}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            maxLength={4000}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="exercise-answer">Réponse modèle *</label>
          <textarea
            id="exercise-answer"
            rows={6}
            value={modelAnswer}
            onChange={(event) => setModelAnswer(event.target.value)}
            maxLength={8000}
            aria-describedby="exercise-answer-hint"
            required
          />
          <span id="exercise-answer-hint" className={styles.fieldHint}>
            Affichée à l&apos;apprenant·e seulement après qu&apos;il ou elle a soumis sa propre réponse.
          </span>
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={parcoursStyles.btnPrimary} disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer l'exercice"}
          </button>
          {saved && <span className={styles.savedNote}>Exercice enregistré.</span>}
        </div>
      </form>
    </section>
  );
}
