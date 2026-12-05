import { fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAdminModule, getAdminModule, updateAdminModule } from "@/lib/api";

import EditModulePage from "./[id]/page";
import NewModulePage from "./nouveau/page";

const pushMock = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "module-1" }),
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/lib/api", () => ({
  createAdminModule: vi.fn(),
  getAdminModule: vi.fn(),
  updateAdminModule: vi.fn(),
  logout: vi.fn(),
}));

const createAdminModuleMock = vi.mocked(createAdminModule);
const getAdminModuleMock = vi.mocked(getAdminModule);
const updateAdminModuleMock = vi.mocked(updateAdminModule);

const savedModule = {
  id: "module-1",
  title: "Git essentiel",
  shortDescription: "Les bases de Git",
  learningObjective: "Savoir versionner son code",
  displayOrder: 1,
  publicationStatus: "published" as const,
  updatedAt: "2026-11-04T10:00:00.000Z",
};

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("Formulaire de creation d'un module", () => {
  it("cree un brouillon sans ordre impose puis revient a la liste", async () => {
    createAdminModuleMock.mockResolvedValue({ ...savedModule, publicationStatus: "draft" });

    render(<NewModulePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Créer un module" })).toBeInTheDocument();
    fill("Titre *", "Git essentiel");
    fill("Description courte *", "Les bases de Git");
    fill("Objectif pédagogique *", "Savoir versionner son code");
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() => expect(pushMock).toHaveBeenCalledWith("/admin/modules"));
    expect(createAdminModuleMock).toHaveBeenCalledWith({
      title: "Git essentiel",
      shortDescription: "Les bases de Git",
      learningObjective: "Savoir versionner son code",
      displayOrder: undefined,
      publicationStatus: "draft",
    });
  });

  it("affiche l'erreur de l'API et reste sur le formulaire", async () => {
    createAdminModuleMock.mockRejectedValue(new Error("Un module porte deja ce titre"));

    render(<NewModulePage />);

    fill("Titre *", "Git essentiel");
    fill("Description courte *", "Doublon");
    fill("Objectif pédagogique *", "Doublon");
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Un module porte deja ce titre");
    expect(pushMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled();
  });
});

describe("Formulaire de modification d'un module", () => {
  it("pre-remplit le formulaire et enregistre le nouveau statut", async () => {
    getAdminModuleMock.mockResolvedValue(savedModule);
    updateAdminModuleMock.mockResolvedValue({ ...savedModule, publicationStatus: "hidden" });

    render(<EditModulePage />);

    expect(await screen.findByRole("heading", { level: 1, name: "Git essentiel" })).toBeInTheDocument();

    // Onglets vers les autres sous-pages du module, l'onglet courant est signale
    const tabs = within(screen.getByRole("navigation", { name: "Sections du module" }));
    expect(tabs.getByRole("link", { name: "Informations" })).toHaveAttribute("aria-current", "page");
    expect(tabs.getByRole("link", { name: "Ressources" })).toHaveAttribute(
      "href",
      "/admin/modules/module-1/ressources",
    );
    expect(tabs.getByRole("link", { name: "Quiz & exercice" })).toHaveAttribute(
      "href",
      "/admin/modules/module-1/evaluation",
    );

    expect(screen.getByLabelText("Titre *")).toHaveValue("Git essentiel");
    expect(screen.getByLabelText("Ordre *")).toHaveValue(1);
    expect(screen.getByLabelText("Statut *")).toHaveValue("published");

    fireEvent.change(screen.getByLabelText("Statut *"), { target: { value: "hidden" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    await vi.waitFor(() => expect(pushMock).toHaveBeenCalledWith("/admin/modules"));
    expect(updateAdminModuleMock).toHaveBeenCalledWith("module-1", {
      title: "Git essentiel",
      shortDescription: "Les bases de Git",
      learningObjective: "Savoir versionner son code",
      displayOrder: 1,
      publicationStatus: "hidden",
    });
  });

  it("affiche une erreur si le module n'existe pas", async () => {
    getAdminModuleMock.mockRejectedValue(new Error("Module introuvable"));

    render(<EditModulePage />);

    expect(await screen.findByText("Module introuvable")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enregistrer" })).not.toBeInTheDocument();
  });
});
