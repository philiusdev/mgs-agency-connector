import "server-only";

import { apiInterneUrl } from "./config";

export type ContenuPublieMgs = {
  content: Record<string, unknown> | null;
  schema_version: number | null;
  revision: number | null;
  published_at: string | null;
};

export type ResultatContenuPublie =
  | { ok: true; data: ContenuPublieMgs }
  | { ok: false; statut: number; code: string; message: string };

function contenuPublieValide(valeur: unknown): valeur is ContenuPublieMgs {
  if (!valeur || typeof valeur !== "object" || Array.isArray(valeur)) return false;
  const contenu = valeur as Record<string, unknown>;
  const document = contenu.content;
  const contentValide =
    document === null
    || (typeof document === "object" && document !== null && !Array.isArray(document));
  return contentValide
    && (typeof contenu.schema_version === "number" && Number.isInteger(contenu.schema_version)
      || contenu.schema_version === null)
    && (typeof contenu.revision === "number" && Number.isInteger(contenu.revision)
      || contenu.revision === null)
    && (typeof contenu.published_at === "string" || contenu.published_at === null);
}

function adresseApiValide(): URL | null {
  try {
    const url = new URL(apiInterneUrl());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      url.username
      || url.password
      || url.search
      || url.hash
      || (url.protocol !== "https:" && !(url.protocol === "http:" && local))
    ) return null;
    return url;
  } catch {
    return null;
  }
}

/**
 * L'API lit uniquement la publication et associe le site aux identifiants
 * serveur ; ceux-ci ne transitent jamais dans l'URL ni dans la réponse.
 */
export async function chargerContenuPublie(): Promise<ResultatContenuPublie> {
  const siteKey = process.env.MGS_SITE_KEY?.trim();
  const siteSecret = process.env.MGS_SITE_SECRET?.trim();
  const api = adresseApiValide();
  if (!siteKey || !siteSecret || !api) {
    return {
      ok: false,
      statut: 503,
      code: "CMS_NON_CONFIGURE",
      message: "Le contenu publié est momentanément indisponible.",
    };
  }

  try {
    const reponse = await fetch(new URL("/v1/site-content-client", api), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Site-Key": siteKey,
        Authorization: `Bearer ${siteSecret}`,
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(4_000),
    });
    if (!reponse.ok) {
      return {
        ok: false,
        statut: 503,
        code: "CMS_INDISPONIBLE",
        message: "Le contenu publié est momentanément indisponible.",
      };
    }

    const payload: unknown = await reponse.json().catch(() => null);
    if (!contenuPublieValide(payload)) {
      return {
        ok: false,
        statut: 502,
        code: "REPONSE_CMS_INVALIDE",
        message: "La plateforme a renvoyé un contenu publié invalide.",
      };
    }

    return {
      ok: true,
      data: {
        content: payload.content,
        schema_version: payload.schema_version,
        revision: payload.revision,
        published_at: payload.published_at,
      },
    };
  } catch {
    return {
      ok: false,
      statut: 503,
      code: "CMS_INDISPONIBLE",
      message: "Le contenu publié est momentanément indisponible.",
    };
  }
}
