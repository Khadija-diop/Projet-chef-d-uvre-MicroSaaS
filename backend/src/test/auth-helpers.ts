import type { Prisma } from "@prisma/client";
import argon2 from "argon2";
import request from "supertest";
import { vi } from "vitest";

import { app } from "../app.js";
import * as userRepository from "../repositories/user.repository.js";

// Utilitaires partages par les tests de routes (exclus du build et de la couverture).

type UserWithRole = Prisma.UserGetPayload<{ include: { role: true } }>;
export type RoleCode = "admin" | "learner";

export function fakeUser(roleCode: RoleCode, passwordHash: string): UserWithRole {
  return {
    id: `user-${roleCode}`,
    email: `${roleCode}@example.com`,
    passwordHash,
    roleId: `role-${roleCode}`,
    role: { id: `role-${roleCode}`, code: roleCode, libelle: roleCode, description: null },
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Ouvre une session authentifiee avec le role demande et renvoie l'agent supertest qui la porte.
 * Le fichier de test doit mocker "../repositories/user.repository.js" (vi.mock).
 * La route de login est limitee a 10 tentatives par fenetre : ouvrir une session par role
 * une seule fois par fichier, dans un beforeAll (le role est lu dans la session, pas en base).
 */
export async function loginAs(roleCode: RoleCode) {
  const passwordHash = await argon2.hash("password123");
  vi.mocked(userRepository).findUserByEmail.mockResolvedValue(fakeUser(roleCode, passwordHash));

  const agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: `${roleCode}@example.com`, password: "password123" });
  return agent;
}

export type SessionAgent = Awaited<ReturnType<typeof loginAs>>;
