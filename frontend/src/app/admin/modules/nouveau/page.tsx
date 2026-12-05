"use client";

import { createAdminModule } from "@/lib/api";

import { FocusHeading } from "../../../focus-heading";
import { BackLink } from "../../../parcours/back-link";
import parcoursStyles from "../../../parcours/parcours.module.css";
import styles from "../../admin.module.css";
import { ModuleForm } from "../module-form";

export default function NewModulePage() {
  return (
    <>
      <BackLink href="/admin/modules" label="Retour à la liste admin" />
      <header className={styles.moduleHeader}>
        <p className={styles.eyebrow}>Administration · Module</p>
        <h1 className={parcoursStyles.pageTitle}>Créer un module</h1>
        <FocusHeading />
      </header>
      <section className={styles.card} aria-labelledby="module-form-title">
        <h2 id="module-form-title">Informations du module</h2>
        <p className={styles.lede}>
          Les champs marqués * sont obligatoires. Les ressources, le quiz et l&apos;exercice s&apos;ajoutent une fois
          le module créé.
        </p>
        <ModuleForm onSubmit={createAdminModule} />
      </section>
    </>
  );
}
