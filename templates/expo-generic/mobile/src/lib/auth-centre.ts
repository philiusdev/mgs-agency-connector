import type { SessionCentre } from "./session";

/**
 * Connexion OTP auprès du centre (Better Auth), même patron que l'app
 * mobile MGS déjà migrée : envoi du code (`type: "sign-in"`), puis
 * `sign-in/email-otp` qui rend le jeton de session. Le jeton porté par
 * l'en-tête `set-auth-token` prime sur celui du corps : pendant la
 * connexion, le centre peut renouveler la session et l'ancien jeton du
 * corps est déjà supprimé.
 */

const DELAI_MS = 12_000;
const LONGUEUR_CODE = 6;

function normaliserEmail(email: string): string {
  return email.trim().normalize("NFKC").toLowerCase();
}

function emailValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function messageServeur(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const record = payload as Record<string, unknown>;
  if (typeof record.message === "string") return record.message;
  if (typeof record.error === "string") return record.error;
  if (record.error && typeof record.error === "object") {
    const message = (record.error as Record<string, unknown>).message;
    if (typeof message === "string") return message;
  }
  return undefined;
}

async function appelerCentre(
  apiUrl: string,
  chemin: string,
  options: { body?: unknown; token?: string } = {},
): Promise<{ payload: unknown; authToken?: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DELAI_MS);
  try {
    const headers = new Headers({ Accept: "application/json" });
    if (options.body !== undefined) headers.set("Content-Type", "application/json");
    if (options.token) headers.set("Authorization", `Bearer ${options.token}`);

    const response = await fetch(`${apiUrl}${chemin}`, {
      method: options.body !== undefined ? "POST" : "GET",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      credentials: "omit",
      cache: "no-store",
      signal: controller.signal,
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(messageServeur(payload) ?? "La demande n’a pas pu aboutir.");
    }
    const authToken = response.headers.get("set-auth-token")?.trim() || undefined;
    return { payload, ...(authToken ? { authToken } : {}) };
  } catch (cause) {
    if (cause instanceof Error && cause.name === "AbortError") {
      throw new Error("Le serveur met trop de temps à répondre. Vérifiez votre connexion puis réessayez.");
    }
    throw cause instanceof Error ? cause : new Error("Impossible de joindre le service de connexion. Vérifiez votre connexion puis réessayez.");
  } finally {
    clearTimeout(timeout);
  }
}

export async function demanderCodeCentre(apiUrl: string, email: string): Promise<void> {
  const adresse = normaliserEmail(email);
  if (!emailValide(adresse)) {
    throw new Error("Adresse e-mail invalide.");
  }
  await appelerCentre(apiUrl, "/api/auth/email-otp/send-verification-otp", {
    body: { email: adresse, type: "sign-in" },
  });
}

export async function verifierCodeCentre(
  apiUrl: string,
  email: string,
  code: string,
): Promise<SessionCentre> {
  const adresse = normaliserEmail(email);
  const otp = code.replace(/\D/g, "");
  if (!emailValide(adresse) || otp.length !== LONGUEUR_CODE) {
    throw new Error("Code invalide ou expiré. Vérifiez-le et réessayez.");
  }

  let resultat: { payload: unknown; authToken?: string };
  try {
    resultat = await appelerCentre(apiUrl, "/api/auth/sign-in/email-otp", {
      body: { email: adresse, otp },
    });
  } catch {
    // Refus générique : il ne révèle ni si le compte existe, ni les essais restants.
    throw new Error("Code invalide ou expiré. Vérifiez-le et réessayez.");
  }

  const data = resultat.payload as {
    token?: unknown;
    user?: { id?: unknown; email?: unknown; name?: unknown };
  } | null;
  const token = resultat.authToken || (typeof data?.token === "string" ? data.token : null);
  if (!token || typeof data?.user?.id !== "string" || typeof data.user.email !== "string") {
    throw new Error("Le service de connexion a renvoyé une réponse invalide.");
  }
  return {
    token,
    user: {
      id: data.user.id,
      email: data.user.email,
      name: typeof data.user.name === "string" ? data.user.name : "",
    },
  };
}

/** Déconnexion au centre, au mieux : la session locale est effacée dans tous les cas par l'appelant. */
export async function deconnecterCentre(apiUrl: string, token: string): Promise<void> {
  try {
    await appelerCentre(apiUrl, "/api/auth/sign-out", { token, body: {} });
  } catch {
    // Centre injoignable : la purge locale reste le geste qui déconnecte l'écran.
  }
}
