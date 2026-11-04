"use client";

import { useParams } from "next/navigation";

import { getAdminModule, type ModuleInput, updateAdminModule } from "@/lib/api";
import { useAsyncData } from "@/lib/use-async-data";

import { FocusHeading } from "../../../focus-heading";
import { AppShell } from "../../../parcours/app-shell";
import { BackLink } from "../../../parcours/back-link";
import parcoursStyles from "../../../parcours/parcours.module.css";
import styles from "../../admin.module.css";
import { ModuleForm } from "../module-form";

export default function EditModulePage() {
  const { id } = useParams<{ id: string }>();
  const { data: moduleDetail, error } = useAsyncData(
    () => getAdminModule(id),
    [id],
    "Impossible de charger ce module pour le moment.",
  );

  return (
    <AppShell active="admin">
      <BackLink href="/admin/modules" label="Retour à la liste admin" />

      {error && <p className={parcoursStyles.error}>{error}</p>}
      {!error && moduleDetail === undefined && <p className={parcoursStyles.empty}>Chargement...</p>}

      {moduleDetail && (
        <>
          <h1 className={parcoursStyles.pageTitle}>Modifier « {moduleDetail.title} »</h1>
          <FocusHeading />
          <p className={styles.lede}>Les champs marqués * sont obligatoires.</p>
          <ModuleForm initial={moduleDetail} onSubmit={(input: ModuleInput) => updateAdminModule(id, input)} />
        </>
      )}
    </AppShell>
  );
}
