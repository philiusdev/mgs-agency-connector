import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Configuration publique de connexion remise à l'application mobile : l'URL
 * de l'API centre (où l'application se connecte) et l'identifiant du site.
 * Aucun secret ici — les identifiants du site restent sur le serveur du
 * site et ne sont jamais livrés au bundle mobile.
 */
export async function GET() {
  const apiUrl = (process.env.MGS_API_URL || process.env.MGS_PLATFORM_URL || "").trim().replace(/\/+$/, "");
  const platformUrl = process.env.MGS_PLATFORM_URL;
  const siteId = process.env.MGS_SITE_ID;
  if (!apiUrl || !platformUrl || !siteId) {
    return NextResponse.json(
      { error: "La configuration publique de connexion est absente." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      api_url: apiUrl,
      platform_url: platformUrl,
      site_id: siteId,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
