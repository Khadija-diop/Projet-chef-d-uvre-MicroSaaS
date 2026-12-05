import { render, screen } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/lib/api";

import { AppShell } from "./app-shell";

let pathname = "/parcours";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const getCurrentUserMock = vi.mocked(getCurrentUser);

beforeEach(() => {
  vi.clearAllMocks();
  pathname = "/parcours";
  getCurrentUserMock.mockResolvedValue({ id: "user-1", email: "learner@example.com", role: "learner" });
});

describe("Shell de l'espace connecte", () => {
  it("affiche la navigation du parcours et marque la page courante d'apres l'URL", async () => {
    pathname = "/parcours/progression";

    render(<AppShell>contenu</AppShell>);

    expect(screen.getByRole("link", { name: "Liste des modules" })).toHaveAttribute("href", "/parcours");
    expect(screen.getByRole("link", { name: "Ma progression" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("main")).toHaveTextContent("contenu");
    await vi.waitFor(() => expect(getCurrentUserMock).toHaveBeenCalledTimes(1));
  });

  it("n'affiche pas le groupe Administration pour un compte apprenant", async () => {
    render(<AppShell>contenu</AppShell>);

    await vi.waitFor(() => expect(getCurrentUserMock).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: "Gérer les modules" })).not.toBeInTheDocument();
  });

  it("affiche le groupe Administration pour un compte admin, actif sous /admin", async () => {
    pathname = "/admin/modules/module-1/evaluation";
    getCurrentUserMock.mockResolvedValue({ id: "user-admin", email: "admin@example.com", role: "admin" });

    render(<AppShell>contenu</AppShell>);

    expect(await screen.findByRole("link", { name: "Gérer les modules" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Liste des modules" })).not.toHaveAttribute("aria-current");
  });

  it("ne redemande pas le role quand seule la page change (shell monte par le layout)", async () => {
    const { rerender } = render(<AppShell>page 1</AppShell>);
    await vi.waitFor(() => expect(getCurrentUserMock).toHaveBeenCalledTimes(1));

    pathname = "/parcours/progression";
    rerender(<AppShell>page 2</AppShell>);

    expect(screen.getByRole("main")).toHaveTextContent("page 2");
    expect(getCurrentUserMock).toHaveBeenCalledTimes(1);
  });
});
