import { describe, expect, it } from "vitest";

import { ApiError } from "./api";
import { errorMessage } from "./error-message";

describe("errorMessage", () => {
  it("renvoie le message de l'API quand il existe", () => {
    expect(errorMessage(new ApiError("Module introuvable", 404), "Repli")).toBe("Module introuvable");
  });

  it("renvoie le message de repli pour une erreur sans message ou une valeur qui n'est pas une Error", () => {
    expect(errorMessage(new Error(""), "Repli")).toBe("Repli");
    expect(errorMessage("boom", "Repli")).toBe("Repli");
    expect(errorMessage(undefined, "Repli")).toBe("Repli");
  });
});
