import { fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type AdminModuleListItem, getCurrentUser, listAdminModules, updateAdminModule } from "@/lib/api";

import AdminModulesPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  listAdminModules: vi.fn(),
  updateAdminModule: vi.fn(),
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const listAdminModulesMock = vi.mocked(listAdminModules);
const updateAdminModuleMock = vi.mocked(updateAdminModule);
const getCurrentUserMock = vi.mocked(getCurrentUser);

function adminModule(overrides: Partial<AdminModuleListItem> = {}): AdminModuleListItem {
  return {
    id: "module-1",
    title: "Git essentiel",
    shortDescription: "Les bases de Git",
    learningObjective: "Savoir versionner son code",
    displayOrder: 1,
    publicationStatus: "published",
    updatedAt: "2026-11-04T10:00:00.000Z",
    resourceCount: 3,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  getCurrentUserMock.mockResolvedValue({ id: "user-admin", email: "admin@example.com", role: "admin" });
});

describe("Page administration des modules", () => {
  it("liste tous les modules avec leur statut de publication et leurs actions", async () => {
    listAdminModulesMock.mockResolvedValue([
      adminModule(),
      adminModule({ id: "module-2", title: "Docker", displayOrder: 2, publicationStatus: "draft", resourceCount: 0 }),
      adminModule({ id: "module-3", title: "CI/CD", displayOrder: 3, publicationStatus: "hidden", resourceCount: 1 }),
    ]);

    render(<AdminModulesPage />);

    const rows = await screen.findAllByRole("row");
    // 1 ligne d'en-tete + 3 modules
    expect(rows).toHaveLength(4);
    expect(within(rows[1]).getByText("Publié")).toBeInTheDocument();
    expect(within(rows[2]).getByText("Brouillon")).toBeInTheDocument();
    expect(within(rows[3]).getByText("Masqué")).toBeInTheDocument();
    expect(screen.getByText("3 modules au total, tous statuts confondus.")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Éditer « Git essentiel »" })).toHaveAttribute(
      "href",
      "/admin/modules/module-1",
    );
    expect(screen.getByRole("link", { name: "Ressources de « Git essentiel » (3)" })).toHaveAttribute(
      "href",
      "/admin/modules/module-1/ressources",
    );
    expect(screen.getByRole("link", { name: /Créer un module/ })).toHaveAttribute("href", "/admin/modules/nouveau");

    // Masquer un module publie, publier un brouillon ou un module masque
    expect(screen.getByRole("button", { name: "Masquer « Git essentiel »" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publier « Docker »" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Publier « CI/CD »" })).toBeInTheDocument();

    // Le groupe Administration est visible pour un compte admin
    expect(await screen.findByRole("link", { name: "Gérer les modules" })).toHaveAttribute("aria-current", "page");
  });

  it("masque un module publie et met a jour son badge", async () => {
    listAdminModulesMock.mockResolvedValue([adminModule()]);
    updateAdminModuleMock.mockResolvedValue({ ...adminModule({ publicationStatus: "hidden" }), resources: [] });

    render(<AdminModulesPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Masquer « Git essentiel »" }));

    expect(await screen.findByText("Masqué")).toBeInTheDocument();
    expect(updateAdminModuleMock).toHaveBeenCalledWith("module-1", { publicationStatus: "hidden" });
    expect(screen.getByRole("button", { name: "Publier « Git essentiel »" })).toBeInTheDocument();
  });

  it("affiche le refus de l'API quand un brouillon incomplet ne peut pas etre publie", async () => {
    listAdminModulesMock.mockResolvedValue([adminModule({ publicationStatus: "draft", learningObjective: "" })]);
    updateAdminModuleMock.mockRejectedValue(new Error("Un module publie doit avoir un objectif pedagogique"));

    render(<AdminModulesPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Publier « Git essentiel »" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "« Git essentiel » : Un module publie doit avoir un objectif pedagogique",
    );
    expect(screen.getByText("Brouillon")).toBeInTheDocument();
  });

  it("affiche l'erreur de l'API, par exemple pour un compte non admin", async () => {
    listAdminModulesMock.mockRejectedValue(new Error("Acces reserve aux administrateurs"));
    getCurrentUserMock.mockResolvedValue({ id: "user-learner", email: "learner@example.com", role: "learner" });

    render(<AdminModulesPage />);

    expect(await screen.findByText("Acces reserve aux administrateurs")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Gérer les modules" })).not.toBeInTheDocument();
  });
});
