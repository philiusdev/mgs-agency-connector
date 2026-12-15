import { NextResponse } from "next/server";

import { callAgency } from "@/lib/agency/client";
import { apiInterneUrl } from "@/lib/mgs-api/config";

export const dynamic = "force-dynamic";

function administrateursAutorises(): Set<string> {
  return new Set(
    (process.env.MGS_SITE_ADMIN_EMAILS ?? "")
      .split(/[,\n;]/)
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Passerelle mobile : le jeton Bearer de l'application est validé auprès de
 * l'API centre (`GET /api/auth/get-session`, plugin bearer de Better Auth) —
 * jamais localement. Seul un administrateur configuré du site accède ensuite
 * au relais agence, qui présente les identifiants du site côté serveur.
 */
export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token.length > 8192) {
    return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  }

  if (!process.env.MGS_SITE_KEY || !process.env.MGS_SITE_SECRET) {
    console.error("[mgs-mobile] La passerelle du site n’est pas configurée.");
    return NextResponse.json({ error: "Le connecteur du site est momentanément indisponible." }, { status: 503 });
  }

  let email: string | null = null;
  try {
    const reponse = await fetch(`${apiInterneUrl()}/api/auth/get-session`, {
      headers: { authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(4000),
    });
    if (reponse.ok) {
      const payload = (await reponse.json().catch(() => null)) as {
        user?: { email?: unknown } | null;
      } | null;
      email = typeof payload?.user?.email === "string" ? payload.user.email : null;
    }
  } catch {
    return NextResponse.json({ error: "Le connecteur du site est momentanément indisponible." }, { status: 503 });
  }

  if (!email) {
    return NextResponse.json({ error: "Session invalide ou expirée." }, { status: 401 });
  }

  if (!administrateursAutorises().has(email.trim().toLowerCase())) {
    return NextResponse.json({ error: "Cet utilisateur n’est pas autorisé à gérer le site." }, { status: 403 });
  }

  const agency = await callAgency<unknown>("/api/v1/agency");
  if (agency === null) {
    return NextResponse.json(
      { error: "Le connecteur MGS ne répond pas pour le moment." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(agency, { headers: { "Cache-Control": "no-store, private" } });
}
