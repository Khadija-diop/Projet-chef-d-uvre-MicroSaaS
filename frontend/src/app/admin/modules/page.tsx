"use client";

import Link from "next/link";
import { useState } from "react";

import { type AdminModuleListItem, listAdminModules, updateAdminModule } from "@/lib/api";
import { announce } from "@/lib/announce";
import { useAsyncData } from "@/lib/use-async-data";

import { FocusHeading } from "../../focus-heading";
import { AppShell } from "../../parcours/app-shell";
import { EditIcon, EyeIcon, EyeOffIcon, ListIcon, PlusIcon, QuizIcon } from "../../parcours/icons";
import parcoursStyles from "../../parcours/parcours.module.css";
import styles from "../admin.module.css";
import { PUBLICATION_META, PublicationBadge } from "../publication-badge";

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
        caughtError instanceof Error && caughtError.message
          ? caughtError.message
          : "La mise à jour du statut a échoué.";
      setActionError(`« ${module.title} » : ${message}`);
    } finally {
      setPendingId(null);
    }
  }

  return (
    <AppShell active="admin">
      <div className={styles.toolbar}>
        <div>
          <h1 className={parcoursStyles.pageTitle}>Administration   Modules</h1>
          <FocusHeading />
          {modules && (
            <p className={styles.lede}>
              {modules.length} {modules.length > 1 ? "modules" : "module"} au total, tous statuts confondus.
            </p>
          )}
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
          <table className={styles.table}>
            <caption className="sr-only">Liste des modules du parcours avec statut de publication</caption>
            <thead>
              <tr>
                <th scope="col">Titre</th>
                <th scope="col">Statut</th>
                <th scope="col">Ordre</th>
                <th scope="col">Actions</th>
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
                    <td>{module.title}</td>
                    <td>
                      <PublicationBadge status={module.publicationStatus} />
                    </td>
                    <td className={styles.num}>{module.displayOrder}</td>
                    <td>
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
    </AppShell>
  );
}
