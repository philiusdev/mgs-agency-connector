/**
 * État public de blocage d'un site, côté proxy.
 *
 * Le centre de contrôle expose `GET /v1/public/etat-site?slug=…` : `bloque`
 * vaut vrai quand l'abonnement de l'espace n'est pas réglé (coupure de
 * facturation) ou que l'espace est suspendu. Le visiteur ne voit jamais la
 * raison : le proxy sert une page d'indisponibilité générique, et les routes
 * de connexion/paiement restent exemptées pour que le client puisse
 * régulariser. Analyse défensive : seul un booléen explicite ferme le site,
 * tout le reste (API muette, réponse illisible) le laisse ouvert.
 *
 * Le slug est celui de CE site dans le centre de contrôle, lu dans
 * `MGS_SITE_SLUG` : absent ou vide, le proxy ne bloque jamais.
 */

export type EtatSite = {
  bloque: boolean;
};

export function analyserEtatSite(valeur: unknown): EtatSite | null {
  if (!valeur || typeof valeur !== "object" || Array.isArray(valeur)) return null;
  const { bloque } = valeur as { bloque?: unknown };
  if (typeof bloque !== "boolean") return null;
  return { bloque };
}

export function lireSlugSite(): string | null {
  const slug = process.env.MGS_SITE_SLUG?.trim();
  return slug ? slug : null;
}
