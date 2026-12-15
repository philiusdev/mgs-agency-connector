import "server-only";

/**
 * Les deux garde-fous des routes d'authentification du site, portés de la
 * vitrine (`lib/securite/limite.ts`, tronqué aux fonctions utilisées ici) :
 * l'origine de la requête et le type de contenu JSON. Le débit, lui, est
 * borné au centre par adresse e-mail (`POST /v1/auth/lien`) : pas de
 * compteur local à maintenir dans le gabarit.
 *
 * `import "server-only"` : ce module ne doit jamais atteindre le navigateur.
 */

/**
 * La requête vient-elle du site lui-même ?
 *
 * Renvoie `false` seulement dans le cas qui compte : le navigateur a déclaré
 * une origine, et cette origine n'est pas la nôtre. Une requête sans en-tête
 * `Origin` — un script, `curl`, un test — passe. `Sec-Fetch-Site` est lu en
 * complément quand il est présent : `cross-site` est refusé même si une
 * origine se trouve identique.
 */
export function depuisLaMemeOrigine(request: Request): boolean {
  const url = new URL(request.url);
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "same-site" && site !== "none") return false;

  const origine = request.headers.get("origin");
  if (!origine || origine === "null") return true;

  try {
    return new URL(origine).origin === url.origin;
  } catch {
    // Une origine illisible n'est pas une origine de confiance.
    return false;
  }
}

/**
 * Le contenu est-il du JSON ? Second verrou : un `<form>` cross-site ne peut
 * envoyer que `application/x-www-form-urlencoded`, `multipart/form-data` ou
 * `text/plain`. Refuser tout le reste ferme la voie même quand le navigateur
 * accepterait de joindre une origine.
 */
export function corpsJson(request: Request): boolean {
  return (request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");
}
