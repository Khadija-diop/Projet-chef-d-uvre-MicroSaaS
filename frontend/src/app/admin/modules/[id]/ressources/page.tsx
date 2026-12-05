"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import {
  createAdminResource,
  deleteAdminResource,
  getAdminModuleResources,
  type ModuleResourceItem,
  type ResourceInput,
  updateAdminResource,
} from "@/lib/api";
import { errorMessage } from "@/lib/error-message";
import { announce } from "@/lib/announce";
import { useAsyncData } from "@/lib/use-async-data";

import { BackLink } from "../../../../parcours/back-link";
import { CloseIcon, EditIcon, PlusIcon } from "../../../../parcours/icons";
import parcoursStyles from "../../../../parcours/parcours.module.css";
import { ResourceIcon } from "../../../../parcours/resource-icon";
import { RESOURCE_TYPE_LABELS } from "../../../../parcours/resource-meta";
import styles from "../../../admin.module.css";
import { ModuleAdminHeader } from "../module-admin-header";
import { ResourceForm } from "./resource-form";

// null = formulaire ferme, "new" = creation, sinon la ressource en cours d'edition.
type FormState = null | "new" | ModuleResourceItem;

function sortByOrder(resources: ModuleResourceItem[]) {
  return [...resources].sort((a, b) => a.displayOrder - b.displayOrder);
}

export default function AdminModuleResourcesPage() {
  const { id } = useParams<{ id: string }>();
  const { data: moduleResources, error, setData: setModuleResources } = useAsyncData(
    () => getAdminModuleResources(id),
    [id],
    "Impossible de charger ce module pour le moment.",
  );
  const [form, setForm] = useState<FormState>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const resources = moduleResources ? sortByOrder(moduleResources.resources) : [];
  const nextOrder = resources.reduce((max, resource) => Math.max(max, resource.displayOrder), 0) + 1;

  function replaceResources(update: (current: ModuleResourceItem[]) => ModuleResourceItem[]) {
    setModuleResources((current) => (current ? { ...current, resources: update(current.resources) } : current));
  }

  async function handleSave(input: ResourceInput) {
    if (form === "new") {
      const created = await createAdminResource(id, input);
      replaceResources((current) => [...current, created]);
      announce(`Ressource « ${created.title} » ajoutée.`);
    } else if (form) {
      const updated = await updateAdminResource(id, form.id, input);
      replaceResources((current) => current.map((resource) => (resource.id === updated.id ? updated : resource)));
      announce(`Ressource « ${updated.title} » mise à jour.`);
    }
    setForm(null);
  }

  async function handleDelete(resource: ModuleResourceItem) {
    // Suppression definitive si aucun autre module ne propose cette ressource : on confirme.
    if (!window.confirm(`Supprimer la ressource « ${resource.title} » de ce module ?`)) {
      return;
    }

    setActionError(null);
    setDeletingId(resource.id);
    try {
      await deleteAdminResource(id, resource.id);
      replaceResources((current) => current.filter((item) => item.id !== resource.id));
      if (form !== null && form !== "new" && form.id === resource.id) {
        setForm(null);
      }
      announce(`Ressource « ${resource.title} » supprimée.`);
    } catch (caughtError) {
      setActionError(
        errorMessage(caughtError, "La suppression a échoué."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <BackLink href="/admin/modules" label="Retour à la liste admin" />

      {error && <p className={parcoursStyles.error}>{error}</p>}
      {!error && moduleResources === undefined && <p className={parcoursStyles.empty}>Chargement...</p>}

      {moduleResources && (
        <>
          <ModuleAdminHeader moduleId={id} moduleTitle={moduleResources.module.title} section="ressources" />

          <div className={styles.toolbar}>
            <p className={styles.lede}>
              {resources.length} {resources.length > 1 ? "ressources associées" : "ressource associée"} à ce module.
            </p>
            <button type="button" className={parcoursStyles.btnPrimary} onClick={() => setForm("new")}>
              <PlusIcon className={parcoursStyles.btnIcon} />
              Ajouter une ressource
            </button>
          </div>

          {actionError && (
            <p className={styles.formError} role="alert">
              {actionError}
            </p>
          )}

          <div className={styles.tableWrap}>
            <table className={`${styles.table} ${styles.responsiveTable}`}>
              <caption className="sr-only">Ressources associées au module sélectionné</caption>
              <thead>
                <tr>
                  <th scope="col">Contenu</th>
                  <th scope="col" className={styles.colShrink}>Type</th>
                  <th scope="col" className={styles.colShrink}>Ordre</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {resources.length === 0 && (
                  <tr>
                    <td colSpan={4} className={styles.emptyCell}>
                      Aucune ressource pour ce module.
                    </td>
                  </tr>
                )}
                {resources.map((resource) => (
                  <tr key={resource.id}>
                    <td className={styles.cellTitle}><span className={styles.rowTitle}>{resource.title}</span></td>
                    <td className={styles.cellStatus}>
                      <span className={`${parcoursStyles.badge} ${parcoursStyles.badgeTodo} ${styles.typeBadge}`}>
                        <ResourceIcon type={resource.resourceType} />
                        {RESOURCE_TYPE_LABELS[resource.resourceType]}
                      </span>
                    </td>
                    <td className={`${styles.num} ${styles.cellOrder}`}><span className="sr-only">Ordre </span>{resource.displayOrder}</td>
                    <td className={styles.cellActions}>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.btnGhost}
                          onClick={() => setForm(resource)}
                          aria-label={`Éditer « ${resource.title} »`}
                        >
                          <EditIcon className={styles.actionIcon} />
                          Éditer
                        </button>
                        <button
                          type="button"
                          className={styles.btnDangerGhost}
                          onClick={() => handleDelete(resource)}
                          disabled={deletingId === resource.id}
                          aria-label={`Supprimer « ${resource.title} »`}
                        >
                          <CloseIcon className={styles.actionIcon} />
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {form !== null && (
            <ResourceForm
              // Remonte le formulaire quand on passe d'une ressource a une autre.
              key={form === "new" ? "new" : form.id}
              initial={form === "new" ? undefined : form}
              defaultOrder={nextOrder}
              onSubmit={handleSave}
              onCancel={() => setForm(null)}
            />
          )}
        </>
      )}
    </>
  );
}
