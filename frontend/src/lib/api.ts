const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type AuthUser = {
  id: string;
  email: string;
  role: "learner" | "admin";
};

export type ModuleSummary = {
  id: string;
  title: string;
  shortDescription: string;
  learningObjective: string;
  displayOrder: number;
};

export type ModuleResourceItem = {
  id: string;
  title: string;
  content: string;
  resourceType: "article" | "video" | "link" | "checklist";
  displayOrder: number;
};

export type ModuleDetail = ModuleSummary & {
  resources: ModuleResourceItem[];
};

export type QuizChoice = {
  id: string;
  label: string;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  displayOrder: number;
  choices: QuizChoice[];
};

export type Quiz = {
  id: string;
  questions: QuizQuestion[];
};

export type QuizAnswer = {
  questionId: string;
  choiceId: string;
};

export type QuizResult = {
  questionId: string;
  correctChoiceId: string;
  isCorrect: boolean;
};

export type QuizAttemptResult = {
  score: number;
  totalCount: number;
  results: QuizResult[];
};

export type Exercise = {
  id: string;
  prompt: string;
  submittedAnswer: string | null;
  modelAnswer: string | null;
};

export type ProgressStatus = "todo" | "in_progress" | "done";

export type ModuleProgress = {
  moduleId: string;
  status: ProgressStatus;
  updatedAt: string;
};

export type ProgressOverview = {
  totalCount: number;
  doneCount: number;
  remainingCount: number;
  percentage: number;
  modules: Array<{ id: string; title: string; displayOrder: number; status: ProgressStatus }>;
};

// --- Administration ---

export type PublicationStatus = "draft" | "published" | "hidden";

export type AdminModuleSummary = ModuleSummary & {
  publicationStatus: PublicationStatus;
  updatedAt: string;
};

export type AdminModuleListItem = AdminModuleSummary & {
  resourceCount: number;
};

/** Page "Ressources" : le titre du module et ses ressources, en une reponse. */
export type AdminModuleResources = {
  module: { id: string; title: string };
  resources: ModuleResourceItem[];
};

export type ModuleInput = {
  title: string;
  shortDescription: string;
  learningObjective: string;
  displayOrder?: number;
  publicationStatus: PublicationStatus;
};

export type ResourceInput = {
  title: string;
  content: string;
  resourceType: ModuleResourceItem["resourceType"];
  displayOrder?: number;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    // Erreur reseau ou CORS : la requete n'a jamais atteint l'API
    throw new ApiError("Impossible de joindre le serveur", 0);
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(body?.error ?? "Une erreur est survenue", response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function register(email: string, password: string) {
  return request<AuthUser>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function login(email: string, password: string) {
  return request<AuthUser>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function logout() {
  return request<void>("/api/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return request<AuthUser | null>("/api/auth/me");
}

export function listModules() {
  return request<ModuleSummary[]>("/api/modules");
}

export function getModule(id: string) {
  return request<ModuleDetail>(`/api/modules/${id}`);
}

export function getQuiz(moduleId: string) {
  return request<Quiz>(`/api/modules/${moduleId}/quiz`);
}

export function submitQuizAttempt(moduleId: string, answers: QuizAnswer[]) {
  return request<QuizAttemptResult>(`/api/modules/${moduleId}/quiz/attempts`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

export function getExercise(moduleId: string) {
  return request<Exercise>(`/api/modules/${moduleId}/exercise`);
}

export function submitExercise(moduleId: string, answer: string) {
  return request<{ submittedAnswer: string; modelAnswer: string }>(
    `/api/modules/${moduleId}/exercise/completions`,
    { method: "POST", body: JSON.stringify({ answer }) },
  );
}

export function getProgress() {
  return request<ProgressOverview>("/api/progress");
}

export function setModuleProgress(moduleId: string, status: ProgressStatus) {
  return request<ModuleProgress>(`/api/progress/${moduleId}`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
}

// --- Administration (reserve au role admin, controle cote API) ---

export function listAdminModules() {
  return request<AdminModuleListItem[]>("/api/admin/modules");
}

export function getAdminModule(id: string) {
  return request<AdminModuleSummary>(`/api/admin/modules/${id}`);
}

export function createAdminModule(input: ModuleInput) {
  return request<AdminModuleSummary>("/api/admin/modules", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminModule(id: string, input: Partial<ModuleInput>) {
  return request<AdminModuleSummary>(`/api/admin/modules/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function getAdminModuleResources(moduleId: string) {
  return request<AdminModuleResources>(`/api/admin/modules/${moduleId}/resources`);
}

export function createAdminResource(moduleId: string, input: ResourceInput) {
  return request<ModuleResourceItem>(`/api/admin/modules/${moduleId}/resources`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateAdminResource(moduleId: string, resourceId: string, input: Partial<ResourceInput>) {
  return request<ModuleResourceItem>(`/api/admin/modules/${moduleId}/resources/${resourceId}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export function deleteAdminResource(moduleId: string, resourceId: string) {
  return request<void>(`/api/admin/modules/${moduleId}/resources/${resourceId}`, { method: "DELETE" });
}

// --- Administration du quiz et de l'exercice d'un module ---

export type AdminQuizChoice = { id: string; label: string; isCorrect: boolean; displayOrder: number };

export type AdminQuiz = {
  id: string;
  questions: Array<{ id: string; prompt: string; displayOrder: number; choices: AdminQuizChoice[] }>;
};

export type AdminExercise = { id: string; prompt: string; modelAnswer: string };

export type AdminEvaluation = {
  module: { id: string; title: string };
  quiz: AdminQuiz | null;
  exercise: AdminExercise | null;
};

/** Le quiz est envoye en entier ; l'ordre d'affichage suit la position dans les tableaux. */
export type QuizInput = {
  questions: Array<{ prompt: string; choices: Array<{ label: string; isCorrect: boolean }> }>;
};

export type ExerciseInput = { prompt: string; modelAnswer: string };

export function getAdminEvaluation(moduleId: string) {
  return request<AdminEvaluation>(`/api/admin/modules/${moduleId}/evaluation`);
}

export function saveAdminQuiz(moduleId: string, input: QuizInput) {
  return request<AdminQuiz>(`/api/admin/modules/${moduleId}/quiz`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export function saveAdminExercise(moduleId: string, input: ExerciseInput) {
  return request<AdminExercise>(`/api/admin/modules/${moduleId}/exercise`, {
    method: "PUT",
    body: JSON.stringify(input),
  });
}
