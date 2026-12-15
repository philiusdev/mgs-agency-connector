import "server-only";

import { mgsFetch } from "./server";
import { lireSessionMgs, type SessionMgs } from "./session";

export type ResultatAuthMgs = {
  ok: boolean;
  statut: number;
  message?: string;
  redirection?: string;
  setCookies: string[];
};

function setCookies(reponse: { headers: Headers }): string[] {
  return reponse.headers.getSetCookie?.() ?? [];
}

export async function envoyerLienMgs(input: {
  email: string;
  mode: "connexion" | "inscription";
  name?: string;
  callbackURL?: string;
  newUserCallbackURL?: string;
  errorCallbackURL?: string;
}): Promise<ResultatAuthMgs> {
  const reponse = await mgsFetch<{ envoye: boolean }>("/v1/auth/lien", {
    method: "POST",
    body: JSON.stringify(input),
  });
  if (!reponse.ok) {
    return {
      ok: false,
      statut: reponse.statut,
      message: reponse.erreur,
      setCookies: setCookies(reponse),
    };
  }
  return { ok: true, statut: 200, setCookies: setCookies(reponse) };
}

export async function deconnecterMgs(origine?: string): Promise<ResultatAuthMgs> {
  const reponse = await mgsFetch<unknown>("/api/auth/sign-out", {
    method: "POST",
    headers: origine ? { origin: origine } : undefined,
    body: JSON.stringify({}),
  });
  return {
    ok: reponse.ok,
    statut: reponse.statut,
    message: reponse.ok ? undefined : reponse.erreur,
    setCookies: setCookies(reponse),
  };
}

export async function sessionMgs(): Promise<SessionMgs | null> {
  // Contrat historique conserve pour les anciens appelants : un service
  // injoignable vaut absence de session. Les appelants qui doivent
  // distinguer l'indisponibilite appellent lireSessionMgs() directement.
  return lireSessionMgs().catch(() => null);
}
