import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const racineGabarit = new URL("../templates/next-generic/", import.meta.url);

async function lire(chemin) {
  return readFile(new URL(chemin, racineGabarit), "utf8");
}

test("le gabarit monte le bouton flottant en mode public, sans jamais charger l'espace admin", async () => {
  const layout = await lire("app/layout.tsx");
  assert.match(layout, /AgencyFloatingButton/);
  assert.match(layout, /mode="public"/);
  assert.match(layout, /loadPublicAgencySpace/);
  // L'espace admin complet (abonnement, demandes, factures) ne doit jamais
  // être sérialisé dans une page publique : c'est le mode public, et lui seul.
  assert.doesNotMatch(layout, /loadAgencySpace\(/);
});

test("le bouton est masqué sur /admin, /connexion et /auth, via le chemin posé par le proxy", async () => {
  const layout = await lire("app/layout.tsx");
  for (const prefixe of ["/admin", "/connexion", "/auth"]) {
    assert.match(layout, new RegExp(prefixe.replace("/", "\\/")), `masquage absent pour ${prefixe}`);
  }
  const proxy = await lire("proxy.ts");
  assert.match(proxy, /x-mgs-chemin/);
  assert.match(proxy, /request:\s*\{\s*headers/);
});

test(".env.example du gabarit est aligné sur la version annoncée par son package.json", async () => {
  const [exemple, manifeste] = await Promise.all([
    lire(".env.example"),
    readFile(new URL("package.json", racineGabarit), "utf8").then(JSON.parse),
  ]);
  const declaree = exemple.match(/^MGS_TEMPLATE_VERSION=(.+)$/m)?.[1]?.trim();
  assert.equal(declaree, manifeste.version);
});

test("toute variable lue par le gabarit figure dans .env.example", async () => {
  const sources = [];
  async function collecter(chemin) {
    for (const entree of await readdir(new URL(chemin, racineGabarit), { withFileTypes: true })) {
      if (entree.name === "node_modules" || entree.name === ".next") continue;
      const relatif = `${chemin}/${entree.name}`;
      if (entree.isDirectory()) await collecter(relatif);
      else if (/\.tsx?$/.test(entree.name)) sources.push(relatif);
    }
  }
  for (const dossier of ["app", "components", "lib"]) await collecter(dossier);
  sources.push("proxy.ts");

  const lues = new Set();
  for (const source of sources) {
    for (const correspondance of (await lire(source)).matchAll(/process\.env\.([A-Z_][A-Z0-9_]*)/g)) {
      lues.add(correspondance[1]);
    }
  }
  const documentees = new Set(
    (await lire(".env.example"))
      .split("\n")
      .map((ligne) => ligne.match(/^([A-Z_][A-Z0-9_]*)=/)?.[1])
      .filter(Boolean),
  );
  const manquantes = [...lues].filter((nom) => !documentees.has(nom)).sort();
  assert.deepEqual(manquantes, []);
});
