// Comparaison du secret partagé du webhook agence, en temps constant.
//
// Pourquoi un module dédié plutôt qu'une égalité de chaînes dans la route :
// `===` s'arrête au premier caractère différent, donc le temps de réponse
// fuit la longueur du préfixe deviné — un oracle de timing sur le secret, à
// raison d'une requête par caractère. `timingSafeEqual` compare toute la
// valeur avant de répondre. Il lève une exception quand les longueurs
// diffèrent : ce cas est refusé avant l'appel, sans le faire fuir autrement.
//
// Fail-closed : sans secret configuré côté serveur (absent ou vide), aucun
// appel n'est accepté, pas même avec un en-tête vide — c'était déjà le
// comportement de la route, il est conservé tel quel.
//
// Module pur (aucun import Next ou « server-only ») pour rester testable
// directement par `tests/*.test.mjs`, comme `lib/auth/retours.ts`. Il ne
// doit être appelé que depuis du code serveur : `node:crypto` n'existe pas
// dans le navigateur.

import { timingSafeEqual } from "node:crypto";

/**
 * Le secret reçu dans l'en-tête `x-mgs-webhook-secret` est-il celui configuré ?
 *
 * @param secretRecu valeur de l'en-tête, ou `null` s'il est absent
 * @param secretConfigure valeur de `MGS_WEBHOOK_SECRET` côté serveur
 */
export function validerSecretWebhook(
  secretRecu: string | null | undefined,
  secretConfigure: string | undefined,
): boolean {
  if (!secretConfigure || !secretRecu) {
    return false;
  }

  const recu = Buffer.from(secretRecu, "utf8");
  const attendu = Buffer.from(secretConfigure, "utf8");

  // Garde de longueur : `timingSafeEqual` lève si les buffers diffèrent en
  // taille. Un secret d'une autre longueur est simplement refusé.
  if (recu.length !== attendu.length) {
    return false;
  }

  return timingSafeEqual(recu, attendu);
}
