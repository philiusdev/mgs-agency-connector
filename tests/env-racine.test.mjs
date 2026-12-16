import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const racine = new URL("../", import.meta.url);

async function lire(chemin) {
  return readFile(new URL(chemin, racine), "utf8");
}

test("toute variable lue par le connecteur racine figure dans .env.example", async () => {
  const sources = [];
  async function collecter(chemin) {
    for (const entree of await readdir(new URL(chemin, racine), { withFileTypes: true })) {
      if (entree.name === "node_modules" || entree.name === ".next" || entree.name === "tests") continue;
      const relatif = `${chemin}/${entree.name}`;
      if (entree.isDirectory()) await collecter(relatif);
      else if (/\.(mjs|tsx?)$/.test(entree.name)) sources.push(relatif);
    }
  }
  for (const dossier of ["app", "components", "lib", "scripts"]) await collecter(dossier);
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
      .map((ligne) => ligne.match(/^#?\s*([A-Z_][A-Z0-9_]*)=/)?.[1])
      .filter(Boolean),
  );
  const manquantes = [...lues].filter((nom) => !documentees.has(nom)).sort();
  assert.deepEqual(manquantes, []);
});

test("aucune variable Supabase ne subsiste dans le .env racine copié vers les sites", async () => {
  const env = await lire(".env.example");
  assert.doesNotMatch(env, /SUPABASE/);
});

test("aucun secret n'est documenté avec le préfixe public NEXT_PUBLIC_", async () => {
  const env = await lire(".env.example");
  assert.doesNotMatch(env, /^NEXT_PUBLIC_[A-Z_]*SECRET/m);
  assert.match(env, /^NEXT_PUBLIC_MGS_API_URL=/m);
});
