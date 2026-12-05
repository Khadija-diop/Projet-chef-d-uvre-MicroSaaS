"use client";

import { useParams } from "next/navigation";

import { getAdminModule, type ModuleInput, updateAdminModule } from "@/lib/api";
import { useAsyncData } from "@/lib/use-async-data";

import { BackLink } from "../../../parcours/back-link";
import parcoursStyles from "../../../parcours/parcours.module.css";
import styles from "../../admin.module.css";
import { ModuleForm } from "../module-form";
import { ModuleAdminHeader } from "./module-admin-header";

export default function EditModulePage() {
  const { id } = useParams<{ id: string }>();
  const { data: moduleDetail, error } = useAsyncData(
    () => getAdminModule(id),
    [id],
    "Impossible de charger ce module pour le moment.",
  );

  return (
    <>
      <BackLink href="/admin/modules" label="Retour à la liste admin" />

      {error && <p className={parcoursStyles.error}>{error}</p>}
      {!error && moduleDetail === undefined && <p className={parcoursStyles.empty}>Chargement...</p>}

      {moduleDetail && (
        <>
          <ModuleAdminHeader moduleId={id} moduleTitle={moduleDetail.title} section="informations" />
          <section className={styles.card} aria-labelledby="module-form-title">
            <h2 id="module-form-title">Informations du module</h2>
            <p className={styles.lede}>Les champs marqués * sont obligatoires.</p>
            <ModuleForm initial={moduleDetail} onSubmit={(input: ModuleInput) => updateAdminModule(id, input)} />
          </section>
        </>
      )}
    </>
  );
}
