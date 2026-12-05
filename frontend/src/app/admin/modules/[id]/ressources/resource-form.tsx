"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

import type { ModuleResourceItem, ResourceInput } from "@/lib/api";
import { errorMessage } from "@/lib/error-message";

import parcoursStyles from "../../../../parcours/parcours.module.css";
import { EXTERNAL_LINK_TYPES, RESOURCE_TYPE_LABELS, type ResourceType } from "../../../../parcours/resource-meta";
import styles from "../../../admin.module.css";

type ResourceFormProps = {
  /** Ressource a modifier ; absente en creation. */
  initial?: ModuleResourceItem;
  defaultOrder: number;
  onSubmit: (input: ResourceInput) => Promise<void>;
  onCancel: () => void;
};

const TYPES = Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[];

/** Formulaire ressource (creation / edition) affiche sous la table de l'ecran 8. */
export function ResourceForm({ initial, defaultOrder, onSubmit, onCancel }: ResourceFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [resourceType, setResourceType] = useState<ResourceType>(initial?.resourceType ?? "article");
  const [content, setContent] = useState(initial?.content ?? "");
  const [displayOrder, setDisplayOrder] = useState(String(initial?.displayOrder ?? defaultOrder));
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  // Comme dans le prototype : le focus va sur le premier champ a l'ouverture du formulaire.
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const isUrl = EXTERNAL_LINK_TYPES.has(resourceType);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onSubmit({ title, resourceType, content, displayOrder: Number(displayOrder) });
    } catch (caughtError) {
      setError(
        errorMessage(caughtError, "L'enregistrement a échoué."),
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className={styles.card}>
      <h2>{initial ? "Modifier la ressource" : "Ajouter une ressource"}</h2>
      <form onSubmit={handleSubmit}>
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}

        <div className={styles.field}>
          <label htmlFor="resource-title">Intitulé *</label>
          <input
            id="resource-title"
            ref={titleRef}
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="resource-type">Type *</label>
          <select
            id="resource-type"
            value={resourceType}
            onChange={(event) => setResourceType(event.target.value as ResourceType)}
            required
          >
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {RESOURCE_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="resource-content">{isUrl ? "URL *" : "Contenu *"}</label>
          {isUrl ? (
            <input
              id="resource-content"
              type="url"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="https://"
              aria-describedby="resource-content-hint"
              required
            />
          ) : (
            <textarea
              id="resource-content"
              rows={8}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={20000}
              aria-describedby="resource-content-hint"
              required
            />
          )}
          <span id="resource-content-hint" className={styles.fieldHint}>
            {isUrl
              ? "Adresse complète commençant par https:// (ou http://)."
              : "Texte au format Markdown (titres ##, listes -, `code`)."}
          </span>
        </div>

        <div className={styles.field}>
          <label htmlFor="resource-order">Ordre *</label>
          <input
            id="resource-order"
            type="number"
            min={1}
            max={10000}
            step={1}
            value={displayOrder}
            onChange={(event) => setDisplayOrder(event.target.value)}
            required
          />
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={parcoursStyles.btnPrimary} disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer"}
          </button>
          <button type="button" className={parcoursStyles.btnSecondary} onClick={onCancel}>
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}
