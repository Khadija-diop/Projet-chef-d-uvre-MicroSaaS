import type { ReactNode } from "react";

import { AppShell } from "./app-shell";

// Le shell vit dans le layout : il n'est pas remonte (ni le role redemande) a chaque page.
export default function ParcoursLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
