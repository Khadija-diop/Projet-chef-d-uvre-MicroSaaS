"use client";

import { createAdminModule } from "@/lib/api";

import { FocusHeading } from "../../../focus-heading";
import { AppShell } from "../../../parcours/app-shell";
import { BackLink } from "../../../parcours/back-link";
import parcoursStyles from "../../../parcours/parcours.module.css";
import styles from "../../admin.module.css";
import { ModuleForm } from "../module-form";

export default function NewModulePage() {
  return (
    <AppShell active="admin">
      <BackLink href="/admin/modules" label="Retour à la liste admin" />
      <h1 className={parcoursStyles.pageTitle}>Créer un module</h1>
      <FocusHeading />
      <p className={styles.lede}>Les champs marqués * sont obligatoires.</p>
      <ModuleForm onSubmit={createAdminModule} />
    </AppShell>
  );
}
