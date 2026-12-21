import { NextResponse } from "next/server";

import { chargerContenuPublie } from "@/lib/mgs-api/site-content";

export const dynamic = "force-dynamic";

const ENTETES_PRIVEES = { "Cache-Control": "private, no-store" };

export async function GET() {
  const resultat = await chargerContenuPublie();
  if (!resultat.ok) {
    return NextResponse.json(
      { error: { code: resultat.code, message: resultat.message } },
      { status: resultat.statut, headers: ENTETES_PRIVEES },
    );
  }
  return NextResponse.json(resultat.data, { headers: ENTETES_PRIVEES });
}
