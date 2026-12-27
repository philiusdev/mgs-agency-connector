import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { chargerModeleSite, normaliserNomSite } from "../templates/next-generic/lib/site-starters.ts";

const TPL = new URL("../templates/next-generic/", import.meta.url);
const lire = (chemin) => readFile(new URL(chemin, TPL), "utf8");

test("chaque type fournit ses propres repères, étapes et appel à l'action", () => {
  const types = ["boutique", "vitrine", "custom", "application"];
  const modeles = types.map((type) => chargerModeleSite(type));

  for (const modele of modeles) {
    assert.equal(modele.points.length, 3, `${modele.theme} : trois points clés`);
    assert.equal(modele.etapes.length, 3, `${modele.theme} : trois étapes`);
    assert.ok(modele.ctaPrincipal.trim().length > 0);
    assert.ok(modele.ctaSecondaire.trim().length > 0);
    assert.ok(modele.finalTitre.trim().length > 0);
    assert.ok(modele.finalDescription.trim().length > 0);
    assert.ok(modele.points.every((point) => point.trim().length > 0));
    assert.ok(modele.etapes.every((etape) => etape.titre.trim() && etape.description.trim()));
  }

  assert.equal(new Set(modeles.map((modele) => modele.finalTitre)).size, types.length);
  assert.equal(new Set(modeles.map((modele) => modele.etapes[0].titre)).size, types.length);
  assert.equal(new Set(modeles.map((modele) => modele.points[0])).size, types.length);
  // Le nom du client ne vient jamais du modèle de départ.
  assert.equal(chargerModeleSite("boutique").titre.includes("Votre marque"), false);
  assert.equal(normaliserNomSite(""), "Votre marque");
});

test("la page d'accueil reste structurée, accessible et pilotée par le modèle", async () => {
  const page = await lire("app/page.tsx");
  const css = await lire("app/site.css");

  assert.equal((page.match(/<h1/g) ?? []).length, 1, "un seul titre de niveau 1");
  assert.match(page, /<main id="contenu"/);
  assert.match(page, /href="#contenu"/);
  assert.match(page, /aria-label="Navigation principale"/);
  assert.match(page, /aria-label="Points clés du modèle"/);
  assert.match(page, /aria-label=\{`Aperçu graphique/);
  assert.match(page, /modele\.points\.map/);
  assert.match(page, /modele\.etapes\.map/);
  assert.match(page, /modele\.ctaPrincipal/);
  assert.match(page, /modele\.finalTitre/);
  assert.match(page, /<AgencyCredit \/>/);
  assert.match(page, /ApercuVisuel/);
  assert.doesNotMatch(page, /https?:\/\//, "aucune ressource externe dans la page");
  assert.doesNotMatch(page, /<form|<img|<iframe|fetch\(|\/api\//);

  // Les variantes visuelles des quatre types existent dans la feuille partagée.
  for (const type of ["boutique", "custom", "application"]) {
    assert.match(css, new RegExp(`\\.site-shell\\[data-modele="${type}"\\]`));
  }
  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
  assert.match(css, /\.site-shell\[data-modele="boutique"\][\s\S]{0,80}--site-paper:/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(max-width: 680px\)/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /@import|fonts\.googleapis|url\(https?:/);
});

test("les jetons de couleur et de typographie utilisés par la feuille sont définis", async () => {
  const css = await lire("app/site.css");
  const utilises = new Set([...css.matchAll(/var\((--site-[a-z0-9-]+)\)/g)].map((m) => m[1]));
  const definis = new Set([...css.matchAll(/(--site-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const manquants = [...utilises].filter((jeton) => !definis.has(jeton)).sort();
  assert.deepEqual(manquants, []);
});

test("la connexion et l'administration partagent le thème du type sans exposer de secret", async () => {
  const [connexion, admin, layout] = await Promise.all([
    lire("app/connexion/page.tsx"),
    lire("app/admin/page.tsx"),
    lire("app/layout.tsx"),
  ]);

  for (const page of [connexion, admin]) {
    assert.match(page, /chargerModeleSite\(process\.env\.MGS_SITE_TYPE\)/);
    assert.match(page, /normaliserNomSite\(process\.env\.MGS_SITE_NAME\)/);
    assert.match(page, /data-modele=\{modele\.theme\}/);
    assert.doesNotMatch(page, /MGS_SITE_(?:KEY|SECRET)/);
  }
  assert.match(connexion, /site-auth-shell/);
  assert.match(connexion, /<main className="site-auth-main">/);
  assert.match(connexion, /role="status"/);
  assert.match(connexion, /role="alert"/);
  assert.match(connexion, /href="\/connexion"/) === undefined;
  assert.match(admin, /lireSessionAdmin/);
  assert.match(admin, /loadAgencySpace/);
  assert.match(admin, /<AgencyPanel/);
  assert.match(admin, /href="#contenu-admin"/);
  assert.match(admin, /<main id="contenu-admin"/);
  assert.match(layout, /AgencyFloatingButton mode="public"/);
});

test("les gabarits génériques ne codent en dur aucun client ni aucune marque d'exemple", async () => {
  const fichiers = await Promise.all([
    lire("app/page.tsx"),
    lire("app/connexion/page.tsx"),
    lire("app/admin/page.tsx"),
    lire("app/opengraph-image.tsx"),
    lire("lib/site-starters.ts"),
  ]);
  const interdits = /Royal Shop|FasoMode|Maquis Kadi|Boutique Sya|École Horizon|MindGraphixSolution|Mind Graphix Solution/i;

  for (const contenu of fichiers) {
    assert.doesNotMatch(contenu, interdits);
  }
  assert.match(fichiers[3], /export const dynamic = "force-dynamic"/);
  assert.match(fichiers[3], /nomAffiche/);
});
