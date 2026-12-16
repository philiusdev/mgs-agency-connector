import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

import {
  decisionLienMagique,
  urlLienInvalide,
  urlSansJeton,
} from "../templates/next-generic/lib/mgs-api/lien-magique.ts";

const lire = (chemin) => readFile(new URL(chemin, import.meta.url), "utf8");
const TPL = "../templates/next-generic/";

async function fichiersTemplate() {
  const racines = ["app", "lib", "components"];
  const fichiers = [];
  async function marcher(dir) {
    for (const entree of await readdir(new URL(dir, import.meta.url), { withFileTypes: true })) {
      const chemin = `${dir}/${entree.name}`;
      if (entree.isDirectory()) await marcher(chemin);
      else if (/\.(ts|tsx)$/.test(entree.name)) fichiers.push(chemin);
    }
  }
  for (const racine of racines) await marcher(TPL + racine);
  fichiers.push(TPL + "proxy.ts", TPL + ".env.example", TPL + "package.json");
  return fichiers;
}

test("aucune exigence Supabase ne subsiste dans le gabarit", async () => {
  for (const fichier of await fichiersTemplate()) {
    const contenu = await lire(fichier);
    assert.doesNotMatch(contenu, /NEXT_PUBLIC_SUPABASE/, fichier);
    assert.doesNotMatch(contenu, /@supabase\//, fichier);
  }
  const paquet = JSON.parse(await lire(TPL + "package.json"));
  assert.equal(paquet.dependencies["@supabase/ssr"], undefined);
  assert.equal(paquet.dependencies["@supabase/supabase-js"], undefined);
  // Dépendances directes des imports du gabarit (zod, server-only) : déclarées,
  // jamais seulement transitives via eslint.
  assert.ok(paquet.dependencies["zod"], "zod doit être une dépendance directe");
  assert.ok(paquet.dependencies["server-only"], "server-only doit être une dépendance directe");
});

test("le relais /api/auth/* transmet cookies et hôte d'origine vers l'API centre", async () => {
  const relais = await lire(TPL + "app/api/auth/[...all]/route.ts");
  assert.match(relais, /apiInterneUrl\(\)/);
  assert.match(relais, /enteteCookiesMgs/);
  assert.match(relais, /setCookiesMgs/);
  assert.match(relais, /x-forwarded-host/);
  assert.match(relais, /x-forwarded-proto/);
  // Le secret du site ne part jamais sur les endpoints Better Auth : le
  // centre active le plugin bearer, qui lirait un Bearer quelconque comme
  // un jeton de session. Aucun en-tête du site sur ce relais.
  assert.doesNotMatch(relais, /MGS_SITE_(?:KEY|SECRET)/);
});

test("/api/connexion demande le lien au centre avec retour /admin", async () => {
  const route = await lire(TPL + "app/api/connexion/route.ts");
  assert.match(route, /envoyerLienMgs/);
  assert.match(route, /\/admin`/);
  assert.match(route, /depuisLaMemeOrigine/);
});

test("le formulaire poste lien puis code OTP segmenté et navigue vers /admin", async () => {
  const [formulaire, code] = await Promise.all([
    lire(TPL + "app/connexion/form.tsx"),
    lire(TPL + "components/connexion/code-otp-segmente.tsx"),
  ]);
  assert.match(formulaire, /fetch\("\/api\/connexion"/);
  assert.match(formulaire, /\/api\/auth\/email-otp\/send-verification-otp/);
  assert.match(formulaire, /\/api\/auth\/sign-in\/email-otp/);
  assert.match(formulaire, /CodeOtpSegmente/);
  assert.match(code, /CODE_OTP_LONGUEUR = 6/);
  assert.match(code, /one-time-code/);
});

test("décision du lien magique sur /admin : échange, retrait, refus", () => {
  const entree = (surcharge = {}) => ({
    methode: "GET",
    pathname: "/admin",
    jeton: "jeton-de-test",
    sessionValide: false,
    ...surcharge,
  });
  assert.deepEqual(decisionLienMagique(entree()), { action: "echanger", jeton: "jeton-de-test" });
  assert.deepEqual(decisionLienMagique(entree({ jeton: null })), { action: "continuer" });
  assert.deepEqual(decisionLienMagique(entree({ pathname: "/connexion" })), { action: "continuer" });
  assert.deepEqual(decisionLienMagique(entree({ sessionValide: true })), { action: "retirer-jeton" });
  assert.deepEqual(decisionLienMagique(entree({ jeton: "x".repeat(513) })), { action: "lien-invalide" });
  assert.equal(urlSansJeton(new URL("https://site.test/admin?token=abc&suivi=1")).search, "?suivi=1");
  assert.equal(urlLienInvalide(new URL("https://site.test/admin?token=abc")).pathname, "/connexion");
});

test("le proxy échange le lien magique et préserve blocage + exemptions", async () => {
  const proxy = await lire(TPL + "proxy.ts");
  assert.match(proxy, /decisionLienMagique/);
  assert.match(proxy, /echangerLienMagiquePourProxy/);
  assert.match(proxy, /analyserEtatSite/);
  assert.match(proxy, /"\/connexion"/);
  assert.match(proxy, /"\/auth"/);
  assert.match(proxy, /"\/admin"/);
});

test("callback hérité et déconnexion passent par le centre, plus par Supabase", async () => {
  const [callback, deconnexion] = await Promise.all([
    lire(TPL + "app/auth/callback/route.ts"),
    lire(TPL + "app/api/deconnexion/route.ts"),
  ]);
  assert.match(callback, /\/connexion\?erreur=lien-invalide/);
  assert.match(deconnexion, /deconnecterMgs/);
  await assert.rejects(lire(TPL + "lib/supabase/server.ts"));
});

test("les routes mobiles valident le jeton au centre et n'exposent que l'URL du centre", async () => {
  const [config, passerelle] = await Promise.all([
    lire(TPL + "app/api/mobile/config/route.ts"),
    lire(TPL + "app/api/mobile/agency/route.ts"),
  ]);
  assert.match(config, /api_url/);
  assert.doesNotMatch(config, /supabase/);
  assert.match(passerelle, /api\/auth\/get-session/);
  assert.doesNotMatch(passerelle, /getUser\(/);
});

test(".env.example du gabarit ne nomme que des variables du centre", async () => {
  const env = await lire(TPL + ".env.example");
  assert.doesNotMatch(env, /SUPABASE/);
  for (const nom of ["MGS_PLATFORM_URL", "MGS_API_URL", "MGS_SITE_KEY", "MGS_SITE_SECRET", "MGS_SITE_SLUG", "MGS_SITE_ADMIN_EMAILS"]) {
    assert.match(env, new RegExp(`^${nom}=`, "m"), nom);
  }
});
