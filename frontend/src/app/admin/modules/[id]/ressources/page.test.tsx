import { fireEvent, render, screen, within } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  type AdminModuleDetail,
  createAdminResource,
  deleteAdminResource,
  getAdminModule,
  getCurrentUser,
  updateAdminResource,
} from "@/lib/api";

import AdminModuleResourcesPage from "./page";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode } & Record<string, unknown>) =>
    createElement("a", { href, ...rest }, children),
}));

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "module-1" }),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/lib/api", () => ({
  getAdminModule: vi.fn(),
  createAdminResource: vi.fn(),
  updateAdminResource: vi.fn(),
  deleteAdminResource: vi.fn(),
  getCurrentUser: vi.fn(),
  logout: vi.fn(),
}));

const getAdminModuleMock = vi.mocked(getAdminModule);
const createAdminResourceMock = vi.mocked(createAdminResource);
const updateAdminResourceMock = vi.mocked(updateAdminResource);
const deleteAdminResourceMock = vi.mocked(deleteAdminResource);

const lesson = {
  id: "resource-1",
  title: "Les commits",
  content: "## Un commit",
  resourceType: "article" as const,
  displayOrder: 1,
};
const docLink = {
  id: "resource-2",
  title: "Documentation Git",
  content: "https://git-scm.com/doc",
  resourceType: "link" as const,
  displayOrder: 2,
};

function moduleWith(resources: AdminModuleDetail["resources"]): AdminModuleDetail {
  return {
    id: "module-1",
    title: "Git essentiel",
    shortDescription: "Les bases de Git",
    learningObjective: "Savoir versionner son code",
    displayOrder: 1,
    publicationStatus: "published",
    updatedAt: "2026-11-04T10:00:00.000Z",
    resources,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCurrentUser).mockResolvedValue({ id: "user-admin", email: "admin@example.com", role: "admin" });
});

describe("Page ressources d'un module (admin)", () => {
  it("liste les ressources triees par ordre avec leur type", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([docLink, lesson]));

    render(<AdminModuleResourcesPage />);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Ressources   Git essentiel" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2 ressources associées à ce module.")).toBeInTheDocument();

    const rows = screen.getAllByRole("row").slice(1);
    expect(within(rows[0]).getByText("Les commits")).toBeInTheDocument();
    expect(within(rows[0]).getByText("Article")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Documentation Git")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Lien")).toBeInTheDocument();
  });

  it("affiche un etat vide", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([]));

    render(<AdminModuleResourcesPage />);

    expect(await screen.findByText("Aucune ressource pour ce module.")).toBeInTheDocument();
    expect(screen.getByText("0 ressource associée à ce module.")).toBeInTheDocument();
  });

  it("ajoute une video en fin de module, avec un champ URL", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([lesson, docLink]));
    const video = {
      id: "resource-3",
      title: "Git en 10 minutes",
      content: "https://www.youtube.com/watch?v=abc",
      resourceType: "video" as const,
      displayOrder: 3,
    };
    createAdminResourceMock.mockResolvedValue(video);

    render(<AdminModuleResourcesPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Ajouter une ressource/ }));
    expect(screen.getByLabelText("Intitulé *")).toHaveFocus();
    expect(screen.getByLabelText("Ordre *")).toHaveValue(3);

    fireEvent.change(screen.getByLabelText("Intitulé *"), { target: { value: video.title } });
    fireEvent.change(screen.getByLabelText("Type *"), { target: { value: "video" } });
    const urlField = screen.getByLabelText("URL *");
    expect(urlField).toHaveAttribute("type", "url");
    fireEvent.change(urlField, { target: { value: video.content } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByText("Git en 10 minutes")).toBeInTheDocument();
    expect(createAdminResourceMock).toHaveBeenCalledWith("module-1", {
      title: video.title,
      resourceType: "video",
      content: video.content,
      displayOrder: 3,
    });
    expect(screen.queryByRole("button", { name: "Enregistrer" })).not.toBeInTheDocument();
    expect(screen.getByText("3 ressources associées à ce module.")).toBeInTheDocument();
  });

  it("modifie une ressource existante a partir de ses valeurs", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([lesson]));
    updateAdminResourceMock.mockResolvedValue({ ...lesson, title: "Bien ecrire ses commits" });

    render(<AdminModuleResourcesPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Éditer « Les commits »" }));
    expect(screen.getByRole("heading", { name: "Modifier la ressource" })).toBeInTheDocument();
    expect(screen.getByLabelText("Contenu *")).toHaveValue("## Un commit");

    fireEvent.change(screen.getByLabelText("Intitulé *"), { target: { value: "Bien ecrire ses commits" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByText("Bien ecrire ses commits")).toBeInTheDocument();
    expect(updateAdminResourceMock).toHaveBeenCalledWith("module-1", "resource-1", {
      title: "Bien ecrire ses commits",
      resourceType: "article",
      content: "## Un commit",
      displayOrder: 1,
    });
  });

  it("garde le formulaire ouvert et affiche le refus de l'API", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([]));
    createAdminResourceMock.mockRejectedValue(
      new Error("Le contenu d'une video ou d'un lien doit etre une URL http(s)"),
    );

    render(<AdminModuleResourcesPage />);

    fireEvent.click(await screen.findByRole("button", { name: /Ajouter une ressource/ }));
    fireEvent.change(screen.getByLabelText("Intitulé *"), { target: { value: "Piege" } });
    fireEvent.change(screen.getByLabelText("Contenu *"), { target: { value: "texte" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("URL http(s)");
    expect(screen.getByRole("button", { name: "Enregistrer" })).toBeEnabled();
  });

  it("supprime une ressource apres confirmation", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([lesson, docLink]));
    deleteAdminResourceMock.mockResolvedValue(undefined);
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<AdminModuleResourcesPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Supprimer « Les commits »" }));

    await vi.waitFor(() => expect(screen.queryByText("Les commits")).not.toBeInTheDocument());
    expect(confirmSpy).toHaveBeenCalled();
    expect(deleteAdminResourceMock).toHaveBeenCalledWith("module-1", "resource-1");
    expect(screen.getByText("1 ressource associée à ce module.")).toBeInTheDocument();
  });

  it("ne supprime rien si la confirmation est refusee", async () => {
    getAdminModuleMock.mockResolvedValue(moduleWith([lesson]));
    vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<AdminModuleResourcesPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Supprimer « Les commits »" }));

    expect(deleteAdminResourceMock).not.toHaveBeenCalled();
    expect(screen.getByText("Les commits")).toBeInTheDocument();
  });
});
