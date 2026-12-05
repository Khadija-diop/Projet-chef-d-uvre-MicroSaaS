/**
 * Message a afficher pour une erreur attrapee : celui de l'API (ApiError) ou d'une autre
 * Error s'il existe, sinon un message de repli propre a l'ecran.
 */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
