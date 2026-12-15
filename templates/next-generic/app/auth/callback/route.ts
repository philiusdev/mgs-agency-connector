import { NextResponse } from "next/server";
import "server-only";

/**
 * Ancien point d'entrée des liens d'authentification.
 *
 * Les liens émis par l'API centre passent par `/api/auth/magic-link/verify`
 * (échangés côté proxy) et posent eux-mêmes la session. Un ancien lien ne
 * peut plus être validé : on renvoie vers la connexion avec un message clair
 * plutôt que de relayer un paramètre incompréhensible.
 */
export async function GET(request: Request) {
  return NextResponse.redirect(
    new URL("/connexion?erreur=lien-invalide", request.url),
  );
}
