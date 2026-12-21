import { NextResponse } from "next/server";

import { lireSessionAdmin } from "../../agency/_interne/securite";
import { mgsFetch } from "@/lib/mgs-api/server";

export const dynamic = "force-dynamic";

const ENTETES_PRIVEES = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function erreur(code: string, message: string, statut: number): Response {
  return NextResponse.json(
    { error: { code, message } },
    { status: statut, headers: ENTETES_PRIVEES },
  );
}

function origineValide(request: Request): boolean {
  const origine = request.headers.get("origin");
  if (!origine) return false;
  try {
    return new URL(origine).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function accesAdmin(request: Request): Promise<Response | null> {
  const session = await lireSessionAdmin();
  if (!session.ok) {
    return erreur(
      session.motif === "non_connecte" ? "SESSION_ABSENTE" : "ACCES_INTERDIT",
      session.erreur,
      session.statut,
    );
  }
  if (request.method !== "GET" && !origineValide(request)) {
    return erreur("ORIGINE_INVALIDE", "Cette requête doit provenir du site.", 403);
  }
  return null;
}

function siteIdConfigure(): string | null {
  const siteId = process.env.MGS_SITE_ID?.trim();
  return siteId && UUID.test(siteId) ? siteId : null;
}

async function relayer(request: Request, methode: "GET" | "PATCH" | "POST"): Promise<Response> {
  const refus = await accesAdmin(request);
  if (refus) return refus;

  const siteId = siteIdConfigure();
  if (!siteId) return erreur("SITE_ID_NON_CONFIGURE", "L’identifiant du site n’est pas configuré.", 503);

  let chemin = `/v1/admin/sites/${encodeURIComponent(siteId)}/cms`;
  let corps: string | undefined;
  const entetes = new Headers();

  if (methode === "PATCH") {
    let valeur: unknown;
    try {
      valeur = await request.json();
    } catch {
      return erreur("CORPS_INVALIDE", "Le contenu du brouillon est invalide.", 400);
    }
    if (
      !valeur
      || typeof valeur !== "object"
      || Array.isArray(valeur)
      || Object.keys(valeur).sort().join(",") !== "content,schema_version"
    ) {
      return erreur("CORPS_INVALIDE", "Le contenu du brouillon est invalide.", 400);
    }
    const donnees = valeur as { content?: unknown; schema_version?: unknown };
    if (
      !donnees.content
      || typeof donnees.content !== "object"
      || Array.isArray(donnees.content)
      || !Number.isInteger(donnees.schema_version)
      || (donnees.schema_version as number) < 1
      || (donnees.schema_version as number) > 100
    ) {
      return erreur("CORPS_INVALIDE", "Le contenu du brouillon est invalide.", 400);
    }
    chemin += "/draft";
    corps = JSON.stringify(donnees);
    entetes.set("Content-Type", "application/json");
    const phrase = request.headers.get("x-admin-security-phrase");
    if (phrase) entetes.set("x-admin-security-phrase", phrase);
  } else if (methode === "POST") {
    if (!origineValide(request)) {
      return erreur("ORIGINE_INVALIDE", "Cette requête doit provenir du site.", 403);
    }
    chemin += "/publish";
    corps = "{}";
    entetes.set("Content-Type", "application/json");
    const phrase = request.headers.get("x-admin-security-phrase");
    if (phrase) entetes.set("x-admin-security-phrase", phrase);
  }

  const resultat = await mgsFetch<unknown>(chemin, {
    method: methode,
    headers: entetes,
    ...(corps === undefined ? {} : { body: corps }),
  });
  if (!resultat.ok) {
    return erreur(
      resultat.code ?? "CMS_INDISPONIBLE",
      resultat.erreur,
      resultat.statut >= 400 && resultat.statut <= 599 ? resultat.statut : 503,
    );
  }
  return NextResponse.json(resultat.data, { headers: ENTETES_PRIVEES });
}

export async function GET(request: Request): Promise<Response> {
  return relayer(request, "GET");
}

export async function PATCH(request: Request): Promise<Response> {
  return relayer(request, "PATCH");
}

export async function POST(request: Request): Promise<Response> {
  return relayer(request, "POST");
}
