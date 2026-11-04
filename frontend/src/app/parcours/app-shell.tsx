"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import { getCurrentUser, logout } from "@/lib/api";

import { BarIcon, CompassIcon, ListIcon, LogoutIcon, SettingsIcon } from "./icons";
import styles from "./parcours.module.css";

type AppShellProps = {
  active: "modules" | "progress" | "admin";
  children: ReactNode;
};

export function AppShell({ active, children }: AppShellProps) {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);

  // Le groupe "Administration" n'est qu'un raccourci de navigation : l'acces reel aux
  // routes /api/admin reste controle cote API (requireAdmin).
  useEffect(() => {
    let cancelled = false;
    async function loadRole() {
      try {
        const user = await getCurrentUser();
        if (!cancelled) {
          setIsAdmin(user?.role === "admin");
        }
      } catch {
        // Role inconnu : on n'affiche simplement pas le groupe Administration.
      }
    }
    loadRole();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    await logout();
    router.push("/");
  }

  return (
    <div className={styles.appShell}>
      <aside className={styles.sidebar} aria-label="Navigation principale">
        <Link href="/" className={styles.sidebarBrand}>
          <CompassIcon className={styles.brandIcon} />
          Parcours DevOps Guide
        </Link>

        <nav className={styles.sidebarNav} aria-label="Mon parcours">
          <span className={styles.sidebarGroupLabel}>Mon parcours</span>
          <Link
            href="/parcours"
            className={styles.sidebarLink}
            aria-current={active === "modules" ? "page" : undefined}
          >
            <ListIcon className={styles.sidebarLinkIcon} />
            Liste des modules
          </Link>
          <Link
            href="/parcours/progression"
            className={styles.sidebarLink}
            aria-current={active === "progress" ? "page" : undefined}
          >
            <BarIcon className={styles.sidebarLinkIcon} />
            Ma progression
          </Link>
        </nav>

        {isAdmin && (
          <nav className={styles.sidebarNav} aria-label="Administration">
            <span className={styles.sidebarGroupLabel}>Administration</span>
            <Link
              href="/admin/modules"
              className={styles.sidebarLink}
              aria-current={active === "admin" ? "page" : undefined}
            >
              <SettingsIcon className={styles.sidebarLinkIcon} />
              Gérer les modules
            </Link>
          </nav>
        )}

        <div className={styles.sidebarFooter}>
          <button type="button" className={styles.sidebarLink} onClick={handleLogout}>
            <LogoutIcon className={styles.sidebarLinkIcon} />
            Se déconnecter
          </button>
        </div>
      </aside>

      <main id="main-content" className={styles.shellContent}>
        {children}
      </main>
    </div>
  );
}
