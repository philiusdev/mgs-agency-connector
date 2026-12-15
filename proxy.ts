import { NextResponse, type NextRequest } from "next/server";

import { analyserEtatSite, lireSlugSite } from "./lib/etat-site";
import { setCookiesMgs } from "./lib/mgs-api/cookies";
import {
  decisionLienMagique,
  urlLienInvalide,
  urlSansJeton,
} from "./lib/mgs-api/lien-magique";
import { echangerLienMagiquePourProxy, sessionValidePourProxy } from "./lib/mgs-api/proxy";

/**
 * Page d'indisponibilité discrète quand le centre indique que le site est
 * bloqué : le visiteur voit une indisponibilité générique, jamais la raison.
 * La connexion, l'administration et les API restent exemptées pour que le
 * client puisse se connecter et régulariser — les routes de paiement et de
 * preuves vivent sous `/api/`, donc exemptées aussi.
 * Fail-open : slug absent, API muette ou réponse illisible = site ouvert.
 *
 * LE LIEN MAGIQUE PASSE AVANT TOUT REFUS (patron vitrine) : les e-mails
 * portent le jeton sur `/admin?token=…` ; sans échange préalable, la page
 * répondrait la connexion en effaçant la query et le jeton ne serait jamais
 * consommé. La session n'est relue au centre que lorsqu'un jeton est présent
 * sur la cible — le gabarit ne protège pas `/admin` dans le proxy, la page
 * le fait elle-même (`lireSessionAdmin`). Décision bornée dans
 * `lib/mgs-api/lien-magique.ts`, échange dans `lib/mgs-api/proxy.ts`.
 */

const EXCLUS = [
  "/_next/",
  "/api/",
  "/admin",
  "/connexion",
  "/login",
  "/auth",
  "/cgv",
  "/confidentialite",
  "/cookies",
  "/faq",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.ico",
  "/manifest.webmanifest",
];

const DUREE_CACHE_MS = 60_000;
const DELAI_LECTURE_MS = 2500;

let cacheEtat: { bloque: boolean; jusqua: number } | null = null;

async function siteBloque(): Promise<boolean> {
  const slug = lireSlugSite();
  if (!slug) return false;
  if (cacheEtat && Date.now() < cacheEtat.jusqua) return cacheEtat.bloque;

  let endpoint: URL;
  try {
    const base = new URL((process.env.MGS_API_URL || process.env.MGS_PLATFORM_URL || "").trim());
    const locale = base.hostname === "localhost" || base.hostname === "127.0.0.1";
    if ((base.protocol !== "https:" && !locale) || base.username || base.password) return false;
    endpoint = new URL("/v1/public/etat-site", base);
  } catch {
    return false;
  }
  endpoint.searchParams.set("slug", slug);

  const controleur = new AbortController();
  const delai = setTimeout(() => controleur.abort(), DELAI_LECTURE_MS);
  try {
    const reponse = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controleur.signal,
    });
    if (!reponse.ok) return false;
    const etat = analyserEtatSite(await reponse.json().catch(() => null));
    if (etat) {
      cacheEtat = { bloque: etat.bloque, jusqua: Date.now() + DUREE_CACHE_MS };
      return etat.bloque;
    }
    return false;
  } catch {
    return false;
  } finally {
    clearTimeout(delai);
  }
}

function pageIndisponible(): NextResponse {
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Ce site est momentanément indisponible</title>
<style>
*{box-sizing:border-box}html,body{margin:0}
body{min-height:100dvh;display:grid;place-items:center;background:#faf6ef;color:#1c1917;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px}
main{max-width:34rem}
h1{font-size:clamp(1.6rem,5vw,2.4rem);line-height:1.15;margin:0 0 14px}
p{line-height:1.6;color:#57534e;margin:0 0 22px}
a{color:#b33a00;font-weight:600}
</style>
</head>
<body>
<main>
<h1>Ce site est momentanément indisponible</h1>
<p>Merci de votre patience, nous revenons très bientôt. Si vous avez un compte, vous pouvez toujours vous connecter pour continuer.</p>
<p><a href="/connexion">Connexion</a></p>
</main>
</body>
</html>`;
  return new NextResponse(html, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": "3600",
      "X-Robots-Tag": "noindex",
    },
  });
}

function avecCookies(source: Response | null, cible: NextResponse): NextResponse {
  for (const cookie of source ? setCookiesMgs(source.headers) : []) {
    cible.headers.append("set-cookie", cookie);
  }
  return cible;
}

/**
 * Laisse passer en posant le chemin dans un en-tête de requête.
 *
 * Le layout racine ne connaît pas l'URL courante : sans ce relais, il ne peut
 * pas masquer le bouton flottant sur `/admin` ou `/connexion`. L'en-tête est
 * écrit ici, sur une copie des en-têtes reçus : un visiteur qui enverrait son
 * propre `x-mgs-chemin` le voit écrasé, jamais honoré.
 */
function suivantAvecChemin(request: NextRequest): NextResponse {
  const headers = new Headers(request.headers);
  headers.set("x-mgs-chemin", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lien magique d'abord (voir l'en-tête) : seul un GET sur `/admin` porteur
  // d'un jeton déclenche la relecture de session et l'échange éventuel,
  // avant même le blocage d'abonnement ci-dessous.
  if (request.method === "GET" && pathname === "/admin" && request.nextUrl.searchParams.has("token")) {
    const { valide, reponse } = await sessionValidePourProxy(request);
    const decision = decisionLienMagique({
      methode: request.method,
      pathname,
      jeton: request.nextUrl.searchParams.get("token"),
      sessionValide: valide,
    });
    if (decision.action === "echanger") {
      const reponseEchange = await echangerLienMagiquePourProxy(decision.jeton);
      if (reponseEchange?.ok) {
        return avecCookies(reponseEchange, NextResponse.redirect(urlSansJeton(request.nextUrl), 307));
      }
      return avecCookies(reponse, NextResponse.redirect(urlLienInvalide(request.nextUrl), 307));
    }
    if (decision.action === "lien-invalide") {
      return avecCookies(reponse, NextResponse.redirect(urlLienInvalide(request.nextUrl), 307));
    }
    if (decision.action === "retirer-jeton") {
      return avecCookies(reponse, NextResponse.redirect(urlSansJeton(request.nextUrl), 307));
    }
  }

  if (EXCLUS.some((prefixe) => pathname.startsWith(prefixe))) {
    return suivantAvecChemin(request);
  }
  if (await siteBloque()) {
    return pageIndisponible();
  }
  return suivantAvecChemin(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)",
  ],
};
