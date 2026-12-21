import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const ENTETES_PRIVEES = { "Cache-Control": "private, no-store" };

function invalide(): Response {
  return NextResponse.json(
    { error: { code: "REQUETE_REVALIDATION_INVALIDE", message: "La demande de revalidation est invalide." } },
    { status: 400, headers: ENTETES_PRIVEES },
  );
}

export async function POST(request: Request): Promise<Response> {
  if (new URL(request.url).search) return invalide();

  let corps: unknown;
  try {
    corps = await request.json();
  } catch {
    return invalide();
  }
  if (
    !corps
    || typeof corps !== "object"
    || Array.isArray(corps)
    || Object.keys(corps).length !== 1
    || (corps as { path?: unknown }).path !== "/"
  ) return invalide();

  try {
    revalidatePath("/");
    return NextResponse.json({ ok: true, revalidated: true }, { headers: ENTETES_PRIVEES });
  } catch {
    return NextResponse.json(
      { error: { code: "INVALIDATION_CACHE_ECHOUEE", message: "Le cache du site n’a pas pu être invalidé." } },
      { status: 503, headers: ENTETES_PRIVEES },
    );
  }
}
