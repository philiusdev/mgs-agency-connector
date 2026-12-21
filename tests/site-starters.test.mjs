import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { chargerModeleSite, normaliserNomSite } from "../templates/next-generic/lib/site-starters.ts";

test("les quatre types connus ont un modèle distinct et explicite", () => {
  const types = ["boutique", "vitrine", "custom", "application"];
  const modeles = types.map((type) => chargerModeleSite(type));

  assert.equal(new Set(modeles.map((modele) => modele.libelle)).size, types.length);
  assert.deepEqual(modeles.map((modele) => modele.theme), types);
  assert.ok(modeles.every((modele) => /^#[0-9a-f]{6}$/i.test(modele.palette.accent)));
  assert.ok(modeles.every((modele) => modele.elements.length === 3));
});

test("les modèles déclarent uniquement les modules CMS pris en charge", () => {
  const modulesParModele = {
    boutique: ["pages", "seo", "medias", "catalogue", "commandes", "reglages_boutique"],
    vitrine: ["pages", "seo", "medias"],
    custom: [],
    application: ["pages", "seo", "medias", "reglages_application"],
  };

  for (const [type, modules] of Object.entries(modulesParModele)) {
    assert.deepEqual(chargerModeleSite(type).modules, modules);
  }
});

test("le modèle boutique ne présente pas le panier ou le paiement comme déjà actifs", () => {
  const modele = chargerModeleSite("boutique");

  assert.match(modele.description, /à configurer avant toute vente/);
  assert.match(modele.note, /Aucun produit ni paiement réel/);
});

test("le modèle mobile décrit le starter Expo et le build Android manuel", () => {
  const modele = chargerModeleSite("application");

  assert.match(modele.accroche, /Android Expo/);
  assert.match(modele.description, /passerelle MGS côté serveur/);
  assert.match(modele.note, /ne publie pas l’application sur Play Store/);
});

test("un type inconnu revient au modèle vitrine et les noms sont bornés", () => {
  assert.equal(chargerModeleSite(undefined).libelle, "Site vitrine");
  assert.equal(chargerModeleSite("unexpected").libelle, "Site vitrine");
  assert.equal(normaliserNomSite("  Client  "), "Client");
  assert.equal(normaliserNomSite("x".repeat(121)), "Votre marque");
});

test("la page de départ affiche les sections partagées sans prétendre fournir des fonctions métier", async () => {
  const [page, styles] = await Promise.all([
    readFile(new URL("../templates/next-generic/app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/site.css", import.meta.url), "utf8"),
  ]);

  assert.match(page, /modele\.libelle/);
  assert.match(page, /data-modele=\{modele\.theme\}/);
  assert.match(page, /modele\.elements\.map/);
  assert.match(page, /id="offre"/);
  assert.match(page, /id="etapes"/);
  assert.match(page, /href="#contenu"/);
  assert.match(page, /Les contenus affichés sont des repères/);
  assert.match(page, /href="\/connexion"/);
  assert.doesNotMatch(page, /form action|fetch\(|\/api\//);
  assert.match(styles, /@media \(max-width: 680px\)/);
  assert.match(styles, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /\.site-shell\[data-modele="boutique"\]/);
  assert.match(styles, /\.site-shell\[data-modele="custom"\]/);
  assert.match(styles, /\.site-shell\[data-modele="application"\]/);
});

test("les aperçus Open Graph utilisent le nom, le type et une URL canonique HTTPS validée", async () => {
  const [layout, image] = await Promise.all([
    readFile(new URL("../templates/next-generic/app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/opengraph-image.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /lireUrlSite\(process\.env\.MGS_WEBSITE_URL\)/);
  assert.match(layout, /url\.protocol !== "https:"/);
  assert.match(layout, /alternates: \{ canonical: "\/" \}/);
  assert.match(layout, /card: "summary_large_image"/);
  assert.match(layout, /url: "\/opengraph-image"/);
  assert.match(image, /new ImageResponse/);
  assert.match(image, /modele\.palette/);
  assert.match(image, /normaliserNomSite\(process\.env\.MGS_SITE_NAME\)/);
});

test("les versions du connecteur et du modèle synchronisé restent alignées", async () => {
  const [connecteur, modele, verrou] = await Promise.all([
    readFile(new URL("../package.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../templates/next-generic/package.json", import.meta.url), "utf8").then(JSON.parse),
    readFile(new URL("../templates/next-generic/package-lock.json", import.meta.url), "utf8").then(JSON.parse),
  ]);

  assert.equal(connecteur.version, modele.version);
  assert.equal(modele.version, verrou.version);
  assert.equal(modele.version, verrou.packages?.[""]?.version);
});

test("le modèle générique embarque toujours les routes et composants du connecteur", async () => {
  const chemins = [
    "../templates/next-generic/app/api/health/route.ts",
    "../templates/next-generic/app/api/agency/heartbeat/route.ts",
    "../templates/next-generic/app/api/agency/request/route.ts",
    "../templates/next-generic/app/api/site-content/route.ts",
    "../templates/next-generic/app/api/admin/site-content/route.ts",
    "../templates/next-generic/app/api/revalidate/route.ts",
    "../templates/next-generic/app/admin/page.tsx",
    "../templates/next-generic/components/agency/AgencyPanel.tsx",
    "../templates/next-generic/lib/agency/client.ts",
    "../templates/next-generic/lib/mgs-api/site-content.ts",
    "../templates/next-generic/lib/webhooks/signing.ts",
  ];

  for (const chemin of chemins) {
    const contenu = await readFile(new URL(chemin, import.meta.url), "utf8");
    assert.ok(contenu.length > 0, `${chemin} doit être présent dans le modèle`);
  }
});

test("la lecture CMS publique ne retourne que la publication et garde les identifiants côté serveur", async () => {
  const [service, publique, admin, revalidation] = await Promise.all([
    readFile(new URL("../templates/next-generic/lib/mgs-api/site-content.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/api/site-content/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/api/admin/site-content/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/api/revalidate/route.ts", import.meta.url), "utf8"),
  ]);

  assert.match(service, /import ["']server-only["']/);
  assert.match(service, /MGS_SITE_KEY/);
  assert.match(service, /MGS_SITE_SECRET/);
  assert.match(service, /X-Site-Key/);
  assert.match(service, /Authorization/);
  assert.match(service, /\/v1\/site-content-client/);
  assert.match(publique, /["']Cache-Control["']:\s*["']private,\s*no-store["']/i);
  assert.match(service, /content:\s*payload\.content/);
  assert.match(service, /schema_version:\s*payload\.schema_version/);
  assert.match(service, /revision:\s*payload\.revision/);
  assert.match(service, /published_at:\s*payload\.published_at/);
  assert.match(publique, /resultat\.data/);
  assert.doesNotMatch(publique, /MGS_SITE_(?:KEY|SECRET)/);
  assert.match(admin, /lireSessionAdmin/);
  assert.match(admin, /PATCH/);
  assert.match(admin, /POST/);
  assert.match(admin, /x-admin-security-phrase/);
  assert.match(admin, /\/v1\/admin\/sites/);
  assert.doesNotMatch(admin, /MGS_SITE_(?:KEY|SECRET)/);
  assert.match(revalidation, /request\.json/);
  assert.match(revalidation, /new URL\(request\.url\)\.search/);
  assert.match(revalidation, /Object\.keys\(corps\)\.length\s*!==\s*1/);
  assert.match(revalidation, /path\s*!==?\s*["']\/["']/);
  assert.match(revalidation, /revalidatePath\(["']\/["']\)/);
  assert.match(revalidation, /INVALIDATION_CACHE_ECHOUEE/);
  assert.match(revalidation, /Cache-Control["']:\s*["']private,\s*no-store["']/i);
  assert.doesNotMatch(revalidation, /MGS_SITE_(?:KEY|SECRET)/);
});

test("la sonde universelle est incluse dans le modèle généré", async () => {
  const [script, sonde] = await Promise.all([
    readFile(new URL("../scripts/sync-next-template.mjs", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/api/health/route.ts", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(script, /\["app\/api\/health", "app\/api\/health"\]/);
  assert.match(sonde, /service: "mgs-client-site"/);
  assert.match(sonde, /business: "not_configured"/);
  assert.doesNotMatch(sonde, /MGS_SITE_(?:KEY|SECRET)/);
});

test("le mobile authentifie les administrateurs et ne livre jamais de clé MGS dans le bundle", async () => {
  const [gateway, app, login, authCentre, config, workflow] = await Promise.all([
    readFile(new URL("../templates/next-generic/app/api/mobile/agency/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/expo-generic/mobile/src/lib/session.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/expo-generic/mobile/src/app/login.tsx", import.meta.url), "utf8"),
    readFile(new URL("../templates/expo-generic/mobile/src/lib/auth-centre.ts", import.meta.url), "utf8"),
    readFile(new URL("../templates/next-generic/app/api/mobile/config/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/build-client-android.yml", import.meta.url), "utf8"),
  ]);

  const authCheck = gateway.indexOf("api/auth/get-session");
  const adminCheck = gateway.indexOf("administrateursAutorises().has(email");
  const platformCall = gateway.indexOf("await callAgency");
  assert.ok(authCheck < adminCheck && adminCheck < platformCall);
  assert.match(app, /expo-secure-store/);
  assert.doesNotMatch(app, /MGS_SITE_(?:KEY|SECRET)/);
  assert.match(login, /auth-centre/);
  assert.doesNotMatch(login, /auth-email-start|verifyOtp|signInWithOtp/);
  assert.match(authCentre, /email-otp\/send-verification-otp/);
  assert.match(authCentre, /sign-in\/email-otp/);
  assert.match(config, /api_url/);
  assert.doesNotMatch(config, /supabase/);
  assert.doesNotMatch(config, /MGS_SITE_(?:KEY|SECRET)/);
  assert.match(workflow, /workflow_dispatch/);
  assert.match(workflow, /assembleDebug/);
  assert.match(workflow, /app-debug\.apk/);
});
