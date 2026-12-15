/**
 * Décision d'échange d'un lien magique, côté proxy.
 *
 * Les e-mails de connexion ne pointent pas sur
 * `/api/auth/magic-link/verify` : ils portent le jeton sur la page cible
 * elle-même (`/admin?token=…`, voir `app/api/connexion/route.ts`). Le proxy
 * doit donc échanger le jeton AVANT le refus habituel — sinon `/admin`
 * répond la connexion en effaçant la query et le jeton n'est jamais consommé.
 *
 * Ce module est pur (aucun import serveur) pour être testé tel quel par
 * `tests/gabarit-auth-centre.test.mjs` : il décide, il n'appelle jamais l'API.
 * Patron porté de la vitrine (`lib/mgs-api/lien-magique.ts`), cible adaptée
 * au gabarit : la seule page privée y est `/admin`.
 */

/** La seule page qu'un lien magique peut cibler sur le gabarit. */
export const CIBLES_LIEN_MAGIQUE: readonly string[] = ["/admin"];

/** Borne avant tout appel amont : un jeton plus long est un lien invalide. */
export const LONGUEUR_MAX_JETON = 512;

/** Page de connexion avec le motif générique, sans le jeton. */
export const CHEMIN_LIEN_INVALIDE = "/connexion?erreur=lien-invalide";

export type DecisionLienMagique =
  | { action: "echanger"; jeton: string }
  | { action: "retirer-jeton" }
  | { action: "lien-invalide" }
  | { action: "continuer" };

export type EntreeDecisionLienMagique = {
  methode: string;
  pathname: string;
  jeton: string | null;
  sessionValide: boolean;
};

/**
 * Trancher avant le refus du proxy.
 *
 * - GET sur une cible, jeton non vide, aucune session valide : échanger.
 * - Session déjà valide : ne PAS consommer un jeton devenu superflu,
 *   simplement le retirer de l'URL pour qu'il ne reste ni dans l'historique
 *   ni dans la barre d'adresse.
 * - Jeton trop long sans session : lien invalide, sans appeler l'API.
 * - Tout le reste (autre méthode, autre page, pas de jeton) : continuer,
 *   le proxy garde exactement son comportement actuel.
 */
export function decisionLienMagique(entree: EntreeDecisionLienMagique): DecisionLienMagique {
  if (entree.methode !== "GET") return { action: "continuer" };
  if (!CIBLES_LIEN_MAGIQUE.includes(entree.pathname)) return { action: "continuer" };

  const jeton = entree.jeton ?? "";
  if (!jeton) return { action: "continuer" };

  if (entree.sessionValide) return { action: "retirer-jeton" };
  if (jeton.length > LONGUEUR_MAX_JETON) return { action: "lien-invalide" };
  return { action: "echanger", jeton };
}

/** La même page, le jeton retiré — les autres paramètres sont conservés. */
export function urlSansJeton(url: URL): URL {
  const copie = new URL(url);
  copie.searchParams.delete("token");
  return copie;
}

/** La page de connexion avec le seul motif « lien invalide », sans le jeton. */
export function urlLienInvalide(url: URL): URL {
  return new URL(CHEMIN_LIEN_INVALIDE, url);
}
