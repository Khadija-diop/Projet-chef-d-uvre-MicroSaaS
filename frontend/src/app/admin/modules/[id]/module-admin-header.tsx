import Link from "next/link";

import { FocusHeading } from "../../../focus-heading";
import { EditIcon, ListIcon, QuizIcon } from "../../../parcours/icons";
import parcoursStyles from "../../../parcours/parcours.module.css";
import styles from "../../admin.module.css";

export type ModuleAdminSection = "informations" | "ressources" | "evaluation";

const SECTIONS: Array<{ key: ModuleAdminSection; label: string; path: string; icon: typeof EditIcon }> = [
  { key: "informations", label: "Informations", path: "", icon: EditIcon },
  { key: "ressources", label: "Ressources", path: "/ressources", icon: ListIcon },
  { key: "evaluation", label: "Quiz & exercice", path: "/evaluation", icon: QuizIcon },
];

type ModuleAdminHeaderProps = {
  moduleId: string;
  moduleTitle: string;
  section: ModuleAdminSection;
};

/**
 * En-tete commun aux sous-pages d'un module (informations, ressources, quiz & exercice) :
 * le titre du module en h1 et des onglets pour passer de l'une a l'autre sans revenir a la liste.
 */
export function ModuleAdminHeader({ moduleId, moduleTitle, section }: ModuleAdminHeaderProps) {
  return (
    <header className={styles.moduleHeader}>
      <p className={styles.eyebrow}>Administration · Module</p>
      <h1 className={parcoursStyles.pageTitle}>{moduleTitle}</h1>
      <FocusHeading />

      <nav aria-label="Sections du module" className={styles.tabs}>
        {SECTIONS.map(({ key, label, path, icon: Icon }) => (
          <Link
            key={key}
            href={`/admin/modules/${moduleId}${path}`}
            className={styles.tab}
            aria-current={key === section ? "page" : undefined}
          >
            <Icon className={styles.actionIcon} />
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
