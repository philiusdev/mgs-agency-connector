import { NextRequest, NextResponse } from "next/server";

import { apiInterneUrl } from "./config";
import { enteteCookiesMgs, setCookiesMgs } from "./cookies";

function reponseAvecCookies(source: Response | null, cible: NextResponse): NextResponse {
  for (const cookie of source ? setCookiesMgs(source.headers) : []) {
    cible.headers.append("set-cookie", cookie);
  }
  return cible;
}

/** Borne du get-session : 4 s, comme `callAgenceAvecDetail` — une API qui pend ne doit pas retenir chaque navigation. */
const DELAI_SESSION_MS = 4000;

async function sessionValide(request: NextRequest): Promise<{ valide: boolean; reponse: Response | null }> {
  const cookies = enteteCookiesMgs(request.headers.get("cookie"));
  if (!cookies) return { valide: false, reponse: null };

  try {
    const controleur = new AbortController();
    const delai = setTimeout(() => controleur.abort(), DELAI_SESSION_MS);
    let amont: Response;
    try {
      amont = await fetch(`${apiInterneUrl()}/api/auth/get-session`, {
        headers: { cookie: cookies },
        cache: "no-store",
        redirect: "manual",
        signal: controleur.signal,
      });
    } finally {
      clearTimeout(delai);
    }
    if (!amont.ok) return { valide: false, reponse: amont };
    const payload = await amont.json().catch(() => null);
    return {
      valide: Boolean(payload && typeof payload === "object" && (payload as any).user?.id),
      reponse: amont,
    };
  } catch {
    return { valide: false, reponse: null };
  }
}

export async function sessionValidePourProxy(
  request: NextRequest,
): Promise<{ valide: boolean; reponse: Response | null }> {
  return sessionValide(request);
}

/** Délai court de l'échange : un lien magique ne doit pas retenir la page. */
const DELAI_ECHANGE_LIEN_MS = 5000;

/**
 * Échange un jeton de lien magique auprès de l'API centrale.
 *
 * Volontairement sans adresse de retour : avec elle, Better Auth répond une
 * redirection 302 au lieu du JSON accompagné des cookies de session, et le
 * proxy perdrait la session. Sans elle, la vérification pose la session et
 * le proxy recopie ses `set-cookie` sur sa propre redirection.
 *
 * Aucun cookie du visiteur n'est transmis : le jeton seul fait la preuve.
 * Le jeton n'est ni journalisé ni renvoyé au visiteur dans une redirection.
 */
export async function echangerLienMagiquePourProxy(jeton: string): Promise<Response | null> {
  const controleur = new AbortController();
  const delai = setTimeout(() => controleur.abort(), DELAI_ECHANGE_LIEN_MS);
  try {
    return await fetch(
      `${apiInterneUrl()}/api/auth/magic-link/verify?token=${encodeURIComponent(jeton)}`,
      {
        method: "GET",
        cache: "no-store",
        redirect: "manual",
        signal: controleur.signal,
      },
    );
  } catch {
    return null;
  } finally {
    clearTimeout(delai);
  }
}
