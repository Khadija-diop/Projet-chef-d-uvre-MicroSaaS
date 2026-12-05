import type { ReactNode } from "react";

import { AppShell } from "../parcours/app-shell";

// Meme shell que /parcours : il reste monte d'une page d'administration a l'autre.
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
