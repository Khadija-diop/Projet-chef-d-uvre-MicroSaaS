"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import type { AdminModuleSummary, ModuleInput, PublicationStatus } from "@/lib/api";
import { errorMessage } from "@/lib/error-message";
import { announce } from "@/lib/announce";

import parcoursStyles from "../../parcours/parcours.module.css";
import styles from "../admin.module.css";
import { PUBLICATION_META } from "../publication-badge";

type ModuleFormProps = {
  /** Module a modifier ; absent en creation. */
  initial?: AdminModuleSummary;
  onSubmit: (input: ModuleInput) => Promise<{ title: string }>;
};

const STATUSES: PublicationStatus[] = ["draft", "published", "hidden"];

/** Ecran 7 du prototype : meme formulaire en creation et en modification. */
export function ModuleForm({ initial, onSubmit }: ModuleFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription ?? "");
  const [learningObjective, setLearningObjective] = useState(initial?.learningObjective ?? "");
  const [displayOrder, setDisplayOrder] = useState(initial ? String(initial.displayOrder) : "");
  const [publicationStatus, setPublicationStatus] = useState<PublicationStatus>(
    initial?.publicationStatus ?? "draft",
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const saved = await onSubmit({
        title,
        shortDescription,
        learningObjective,
        // Vide en creation : l'API place le module en fin de parcours.
        displayOrder: displayOrder ? Number(displayOrder) : undefined,
        publicationStatus,
      });
      announce(initial ? `Module « ${saved.title} » enregistré.` : `Module « ${saved.title} » créé.`);
      router.push("/admin/modules");
    } catch (caughtError) {
      setError(
        errorMessage(caughtError, "L'enregistrement a échoué."),
      );
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.formGrid} onSubmit={handleSubmit}>
      {error && (
        <p className={`${styles.formError} ${styles.fieldFull}`} role="alert">
          {error}
        </p>
      )}

      <div className={`${styles.field} ${styles.fieldFull}`}>
        <label htmlFor="module-title">Titre *</label>
        <input
          id="module-title"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={150}
          required
        />
      </div>

      <div className={`${styles.field} ${styles.fieldFull}`}>
        <label htmlFor="module-short">Description courte *</label>
        <textarea
          id="module-short"
          rows={2}
          value={shortDescription}
          onChange={(event) => setShortDescription(event.target.value)}
          maxLength={300}
          required
        />
      </div>

      <div className={`${styles.field} ${styles.fieldFull}`}>
        <label htmlFor="module-objective">Objectif pédagogique *</label>
        <textarea
          id="module-objective"
          rows={2}
          value={learningObjective}
          onChange={(event) => setLearningObjective(event.target.value)}
          maxLength={500}
          required
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="module-order">Ordre{initial ? " *" : ""}</label>
        <input
          id="module-order"
          type="number"
          min={1}
          max={10000}
          step={1}
          value={displayOrder}
          onChange={(event) => setDisplayOrder(event.target.value)}
          required={Boolean(initial)}
          aria-describedby={initial ? undefined : "module-order-hint"}
        />
        {!initial && (
          <span id="module-order-hint" className={styles.fieldHint}>
            Laisser vide pour placer le module en fin de parcours.
          </span>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="module-status">Statut *</label>
        <select
          id="module-status"
          value={publicationStatus}
          onChange={(event) => setPublicationStatus(event.target.value as PublicationStatus)}
          required
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {PUBLICATION_META[status].label}
            </option>
          ))}
        </select>
      </div>

      <div className={`${styles.formActions} ${styles.fieldFull}`}>
        <button type="submit" className={parcoursStyles.btnPrimary} disabled={isSubmitting}>
          {isSubmitting ? "Enregistrement..." : "Enregistrer"}
        </button>
        <button type="button" className={parcoursStyles.btnSecondary} onClick={() => router.push("/admin/modules")}>
          Annuler
        </button>
      </div>
    </form>
  );
}
