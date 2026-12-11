import "server-only";

/**
 * Les seuls cookies que le site transmet à l'API MGS sont ceux de Better Auth.
 * Le site peut avoir d'autres cookies (préférences, proxy Vercel, etc.) :
 * ils n'ont aucune raison de sortir vers l'API.
 */
export function estCookieMgs(nom: string): boolean {
  return nom.toLowerCase().includes("better-auth");
}

/** Filtre un en-tête `Cookie` brut pour ne garder que les cookies MGS. */
export function enteteCookiesMgs(brut: string | null | undefined): string {
  if (!brut) return "";
  return brut
    .split(";")
    .map((paire) => paire.trim())
    .filter((paire) => {
      const index = paire.indexOf("=");
      return index > 0 && estCookieMgs(paire.slice(0, index));
    })
    .join("; ");
}

/** Ne recopie que les `set-cookie` de Better Auth vers le navigateur. */
export function setCookiesMgs(source: Headers): string[] {
  return (source.getSetCookie?.() ?? []).filter((cookie) => {
    const index = cookie.indexOf("=");
    return index > 0 && estCookieMgs(cookie.slice(0, index));
  });
}
