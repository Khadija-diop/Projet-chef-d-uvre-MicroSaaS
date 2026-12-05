import type { PublicationStatus } from "@/lib/api";

import { EyeIcon, EyeOffIcon } from "../parcours/icons";
import parcoursStyles from "../parcours/parcours.module.css";
import styles from "./admin.module.css";

export const PUBLICATION_META: Record<PublicationStatus, { icon: typeof EyeIcon; label: string; badgeClass: string }> =
  {
    draft: { icon: EyeOffIcon, label: "Brouillon", badgeClass: styles.badgeDraft },
    published: { icon: EyeIcon, label: "Publié", badgeClass: styles.badgePublished },
    hidden: { icon: EyeOffIcon, label: "Masqué", badgeClass: styles.badgeHidden },
  };

export function PublicationBadge({ status }: { status: PublicationStatus }) {
  const { icon: Icon, label, badgeClass } = PUBLICATION_META[status];
  return (
    <span className={`${parcoursStyles.badge} ${badgeClass}`}>
      <Icon className={parcoursStyles.badgeIcon} />
      {label}
    </span>
  );
}
