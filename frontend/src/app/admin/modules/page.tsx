"use client";

import Link from "next/link";
import { useState } from "react";

import { type AdminModuleListItem, listAdminModules, updateAdminModule } from "@/lib/api";
import { errorMessage } from "@/lib/error-message";
import { announce } from "@/lib/announce";
import { useAsyncData } from "@/lib/use-async-data";

import { FocusHeading } from "../../focus-heading";
import { EditIcon, EyeIcon, EyeOffIcon, ListIcon, PlusIcon, QuizIcon } from "../../parcours/icons";
import parcoursStyles from "../../parcours/parcours.module.css";
import styles from "../admin.module.css";
import { PUBLICATION_META, PublicationBadge } from "../publication-badge";

const STATUS_COUNT_LABELS = {
  published: ["publié", "publiés"],
  draft: ["brouillon", "brouillons"],
  hidden: ["masqué", "masqués"],
} as const;

/** "11 modules : 9 publiés, 1 brouillon, 1 masqué." (statuts absents omis) */
function summarize(modules: AdminModuleListItem[]) {
  const total = `${modules.length} ${modules.length > 1 ? "modules" : "module"}`;
  const parts = (Object.keys(STATUS_COUNT_LABELS) as Array<keyof typeof STATUS_COUNT_LABELS>)
    .map((status) => {
      const count = modules.filter((module) => module.publicationStatus === status).length;
      return count > 0 ? `${count} ${STATUS_COUNT_LABELS[status][count > 1 ? 1 : 0]}` : null;
    })
    .filter(Boolean);
  return parts.length > 0 ? `${total} : ${parts.join(", ")}.` : `${total}.`;
}

export default function AdminModulesPage() {
  const { data: modules, error, setData: setModules } = useAsyncData(
    listAdminModules,
    [],
    "Impossible de charger les modules pour le moment.",
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  // Ecran 6 : un module publie peut etre masque ; un brouillon ou un module masque peut
  // etre publie (l'API refuse la publication d'un module incomplet).
  async function togglePublication(module: AdminModuleListItem) {
    const nextStatus = module.publicationStatus === "published" ? "hidden" : "published";
    setActionError(null);
    setPendingId(module.id);

    try {
      const updated = await updateAdminModule(module.id, { publicationStatus: nextStatus });
      setModules((current) =>
        current?.map((item) =>
          item.id === module.id ? { ...item, publicationStatus: updated.publicationStatus } : item,
        ),
      );
      announce(`Statut de « ${module.title} » mis à jour : ${PUBLICATION_META[updated.publicationStatus].label}.`);
    } catch (caughtError) {
      const message =
        errorMessage(caughtError, "La mise à jour du statut a échoué.");
      setActionError(`« ${module.title} » : ${message}`);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <p className={styles.eyebrow}>Administration</p>
          <h1 className={parcoursStyles.pageTitle}>Modules</h1>
          <FocusHeading />
          {modules && <p className={styles.lede}>{summarize(modules)}</p>}
        </div>
        <Link href="/admin/modules/nouveau" className={parcoursStyles.btnPrimary}>
          <PlusIcon className={parcoursStyles.btnIcon} />
          Créer un module
        </Link>
      </div>

      {error && <p className={parcoursStyles.error}>{error}</p>}
      {!error && modules === undefined && <p className={parcoursStyles.empty}>Chargement...</p>}
      {actionError && (
        <p className={styles.formError} role="alert">
          {actionError}
        </p>
      )}

      {modules && (
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.responsiveTable}`}>
            <caption className="sr-only">Liste des modules du parcours avec statut de publication</caption>
            <thead>
              <tr>
                <th scope="col">Titre</th>
                <th scope="col" className={styles.colShrink}>
                  Statut
                </th>
                <th scope="col" className={styles.colShrink}>
                  Ordre
                </th>
                <th scope="col" className={styles.colActions}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {modules.length === 0 && (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>
                    Aucun module pour le moment.
                  </td>
                </tr>
              )}
              {modules.map((module) => {
                const willHide = module.publicationStatus === "published";
                const ToggleIcon = willHide ? EyeOffIcon : EyeIcon;
                return (
                  <tr key={module.id}>
                    <td className={styles.cellTitle}>
                      <span className={styles.rowTitle}>{module.title}</span>
                      {module.shortDescription && (
                        <span className={styles.rowDescription}>{module.shortDescription}</span>
                      )}
                    </td>
                    <td className={styles.cellStatus}>
                      <PublicationBadge status={module.publicationStatus} />
                    </td>
                    <td className={`${styles.num} ${styles.cellOrder}`}>
                      {/* En vue cartes (mobile), l'en-tete de colonne n'est plus visible. */}
                      <span className="sr-only">Ordre </span>
                      {String(module.displayOrder).padStart(2, "0")}
                    </td>
                    <td className={styles.cellActions}>
                      <div className={styles.rowActions}>
                        <Link
                          href={`/admin/modules/${module.id}`}
                          className={styles.btnGhost}
                          aria-label={`Éditer « ${module.title} »`}
                        >
                          <EditIcon className={styles.actionIcon} />
                          Éditer
                        </Link>
                        <Link
                          href={`/admin/modules/${module.id}/ressources`}
                          className={styles.btnGhost}
                          aria-label={`Ressources de « ${module.title} » (${module.resourceCount})`}
                        >
                          <ListIcon className={styles.actionIcon} />
                          Ressources ({module.resourceCount})
                        </Link>
                        <Link
                          href={`/admin/modules/${module.id}/evaluation`}
                          className={styles.btnGhost}
                          aria-label={`Quiz et exercice de « ${module.title} »`}
                        >
                          <QuizIcon className={styles.actionIcon} />
                          Quiz & exercice
                        </Link>
                        <button
                          type="button"
                          className={styles.btnGhost}
                          onClick={() => togglePublication(module)}
                          disabled={pendingId === module.id}
                          aria-label={`${willHide ? "Masquer" : "Publier"} « ${module.title} »`}
                        >
                          <ToggleIcon className={styles.actionIcon} />
                          {willHide ? "Masquer" : "Publier"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
