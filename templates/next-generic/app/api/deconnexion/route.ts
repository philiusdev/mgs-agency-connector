import { NextResponse } from "next/server";
import "server-only";

import { enregistrerActiviteConnexion } from "@/lib/customer-activity";
import { deconnecterMgs } from "@/lib/mgs-api/auth";
import { depuisLaMemeOrigine } from "@/lib/securite/limite";

export async function POST(request: Request) {
  if (!depuisLaMemeOrigine(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  const activite = await enregistrerActiviteConnexion("deconnexion");
  if (!activite.ok) {
    console.error("[mgs-activity] Déconnexion non relayée.", activite.error);
  }

  const origine = new URL(request.url).origin;
  const resultat = await deconnecterMgs(origine);
  const reponse = NextResponse.redirect(`${origine}/connexion?deconnexion=1`, { status: 303 });
  for (const cookie of resultat.setCookies) reponse.headers.append("set-cookie", cookie);
  return reponse;
}

export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/admin", request.url));
}
