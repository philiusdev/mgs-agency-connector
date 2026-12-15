import { NextRequest, NextResponse } from "next/server";
import "server-only";

import { apiInterneUrl } from "@/lib/mgs-api/config";
import { enteteCookiesMgs, setCookiesMgs } from "@/lib/mgs-api/cookies";

async function proxy(request: NextRequest): Promise<NextResponse> {
  const cible = new URL(request.nextUrl.pathname + request.nextUrl.search, apiInterneUrl());
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.set("x-forwarded-host", request.nextUrl.host);
  headers.set("x-forwarded-proto", request.nextUrl.protocol.replace(":", ""));

  const cookies = enteteCookiesMgs(request.headers.get("cookie"));
  if (cookies) headers.set("cookie", cookies);
  else headers.delete("cookie");

  let body: ArrayBuffer | undefined;
  if (!["GET", "HEAD"].includes(request.method)) {
    body = await request.arrayBuffer();
  }

  let amont: Response;
  try {
    amont = await fetch(cible, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
  } catch (erreur) {
    console.error("[mgs-auth-proxy] API indisponible", erreur);
    return NextResponse.json(
      { error: { code: "API_INDISPONIBLE", message: "Service d'authentification indisponible." } },
      { status: 503 },
    );
  }

  const reponseHeaders = new Headers();
  amont.headers.forEach((valeur, cle) => {
    const nom = cle.toLowerCase();
    if (nom === "set-cookie" || nom === "content-encoding" || nom === "content-length") return;
    reponseHeaders.set(cle, valeur);
  });
  for (const cookie of setCookiesMgs(amont.headers)) {
    reponseHeaders.append("set-cookie", cookie);
  }

  const payload = await amont.arrayBuffer();
  return new NextResponse(payload, {
    status: amont.status,
    statusText: amont.statusText,
    headers: reponseHeaders,
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE, proxy as OPTIONS, proxy as HEAD };
