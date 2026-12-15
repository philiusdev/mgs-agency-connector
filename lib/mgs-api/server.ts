import "server-only";

import { cookies } from "next/headers";

import { apiInterneUrl } from "./config";
import { enteteCookiesMgs, setCookiesMgs } from "./cookies";

export type ReponseMgs<T> =
  | { ok: true; statut: number; data: T; headers: Headers }
  | {
      ok: false;
      statut: number;
      erreur: string;
      code?: string;
      details?: unknown;
      headers: Headers;
    };

function messageErreur(
  payload: unknown,
  statut: number,
): { message: string; code?: string; details?: unknown } {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const err = obj.error;
    if (err && typeof err === "object") {
      const e = err as Record<string, unknown>;
      return {
        message: typeof e.message === "string" ? e.message : `Erreur API (${statut})`,
        code: typeof e.code === "string" ? e.code : undefined,
        details: e.details,
      };
    }
    if (typeof obj.message === "string") return { message: obj.message };
  }
  return { message: `Erreur API (${statut})` };
}

async function lirePayload(reponse: Response): Promise<unknown> {
  const type = reponse.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    return reponse.json().catch(() => null);
  }
  const texte = await reponse.text().catch(() => "");
  return texte.length > 0 ? texte : null;
}

export async function mgsFetch<T>(
  chemin: string,
  init: RequestInit = {},
): Promise<ReponseMgs<T>> {
  const url = `${apiInterneUrl()}${chemin.startsWith("/") ? chemin : `/${chemin}`}`;
  const jar = await cookies();
  const cookieHeader = enteteCookiesMgs(jar.toString());

  const headers = new Headers(init.headers);
  if (cookieHeader && !headers.has("cookie")) headers.set("cookie", cookieHeader);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  let reponse: Response;
  // Borne de 4 s, comme `callAgenceAvecDetail` : une API qui pend ne doit
  // pas retenir la page indéfiniment. Le signal de l'appelant, quand il y
  // en a un, reste maître ; sinon le nôtre coupe l'appel (le `catch`
  // ci-dessous le rend alors en 503 explicite, jamais en attente infinie).
  const controleur = new AbortController();
  const delai = setTimeout(() => controleur.abort(), 4000);
  try {
    reponse = await fetch(url, {
      ...init,
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: init.signal ?? controleur.signal,
    });
  } catch (erreur) {
    console.error("[mgs-api] requete impossible", { chemin, erreur });
    return {
      ok: false,
      statut: 503,
      erreur: "Le service d'authentification est momentanément indisponible.",
      code: "API_INDISPONIBLE",
      headers: new Headers(),
    };
  } finally {
    clearTimeout(delai);
  }

  const setCookies = setCookiesMgs(reponse.headers);
  if (setCookies.length > 0) {
    try {
      const cible = await cookies();
      for (const cookie of setCookies) {
        const [paire, ...attrs] = cookie.split(";");
        const index = paire.indexOf("=");
        if (index <= 0) continue;
        const nom = paire.slice(0, index).trim();
        const valeur = paire.slice(index + 1).trim();
        const options: Record<string, unknown> = {};
        for (const attr of attrs) {
          const [cleBrute, ...reste] = attr.trim().split("=");
          const cle = cleBrute.toLowerCase();
          const val = reste.join("=");
          if (cle === "path") options.path = val || "/";
          else if (cle === "domain") options.domain = val;
          else if (cle === "max-age") options.maxAge = Number(val);
          else if (cle === "expires") options.expires = new Date(val);
          else if (cle === "samesite") {
            const s = val.toLowerCase();
            options.sameSite = s === "strict" ? "strict" : s === "none" ? "none" : "lax";
          } else if (cle === "httponly") options.httpOnly = true;
          else if (cle === "secure") options.secure = true;
        }
        cible.set(nom, valeur, options as any);
      }
    } catch {
      // Hors contexte mutable : cookies non propagés.
    }
  }

  const payload = await lirePayload(reponse);
  if (!reponse.ok) {
    const err = messageErreur(payload, reponse.status);
    return {
      ok: false,
      statut: reponse.status,
      erreur: err.message,
      code: err.code,
      details: err.details,
      headers: reponse.headers,
    };
  }

  return {
    ok: true,
    statut: reponse.status,
    data: payload as T,
    headers: reponse.headers,
  };
}
