import { NextResponse } from "next/server";
import { z } from "zod";
import "server-only";

import { envoyerLienMgs } from "@/lib/mgs-api/auth";
import { corpsJson, depuisLaMemeOrigine } from "@/lib/securite/limite";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
});

/**
 * Demande de lien de connexion ou de code, relayée au centre (patron
 * vitrine). Le retour pointe sur `/admin` du site : le centre y pose le
 * jeton (`/admin?token=…`), le proxy l'échange avant tout refus. L'URL est
 * construite sur l'origine de la requête — le centre la valide contre ses
 * origines de confiance, une origine forgée y est refusée.
 */
export async function POST(request: Request) {
  if (!depuisLaMemeOrigine(request) || !corpsJson(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Adresse e-mail invalide." }, { status: 400 });
  }

  const origine = new URL(request.url).origin;
  const resultat = await envoyerLienMgs({
    email: parsed.data.email,
    mode: "connexion",
    callbackURL: `${origine}/admin`,
    errorCallbackURL: `${origine}/connexion?erreur=echec-connexion`,
  });

  if (!resultat.ok) {
    return NextResponse.json(
      { error: resultat.message ?? "L'envoi du lien a échoué." },
      { status: resultat.statut >= 400 ? resultat.statut : 502 },
    );
  }

  const reponse = NextResponse.json({ ok: true, distribue: true });
  for (const cookie of resultat.setCookies) reponse.headers.append("set-cookie", cookie);
  return reponse;
}
