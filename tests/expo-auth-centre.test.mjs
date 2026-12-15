import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const lire = (chemin) => readFile(new URL(chemin, import.meta.url), "utf8");
const MOBILE = "../templates/expo-generic/mobile/";

async function fichiersSource() {
  const fichiers = [];
  async function marcher(dir) {
    for (const entree of await readdir(new URL(dir, import.meta.url), { withFileTypes: true })) {
      const chemin = `${dir}/${entree.name}`;
      if (entree.isDirectory()) await marcher(chemin);
      else if (/\.(ts|tsx)$/.test(entree.name)) fichiers.push(chemin);
    }
  }
  await marcher(MOBILE + "src");
  fichiers.push(MOBILE + "package.json", MOBILE + "package-lock.json", "../templates/expo-generic/README.md");
  return fichiers;
}

test("aucune exigence Supabase ne subsiste dans le gabarit Expo", async () => {
  for (const fichier of await fichiersSource()) {
    const contenu = await lire(fichier);
    assert.doesNotMatch(contenu, /supabase/i, fichier);
  }
  const paquet = JSON.parse(await lire(MOBILE + "package.json"));
  assert.equal(paquet.dependencies["@supabase/supabase-js"], undefined);
  await assert.rejects(lire(MOBILE + "src/lib/supabase.ts"));
});

test("la configuration mobile lit api_url du centre et rien d'autre", async () => {
  const config = await lire(MOBILE + "src/lib/configuration.ts");
  assert.match(config, /api_url/);
  assert.match(config, /apiUrl/);
  assert.doesNotMatch(config, /supabase_url|supabase_anon_key/);
});

test("le login passe par l'OTP Better Auth du centre (patron mobile MGS)", async () => {
  const [authCentre, login] = await Promise.all([
    lire(MOBILE + "src/lib/auth-centre.ts"),
    lire(MOBILE + "src/app/login.tsx"),
  ]);
  assert.match(authCentre, /\/api\/auth\/email-otp\/send-verification-otp/);
  assert.match(authCentre, /type: "sign-in"/);
  assert.match(authCentre, /\/api\/auth\/sign-in\/email-otp/);
  assert.match(authCentre, /set-auth-token/);
  assert.match(authCentre, /\/api\/auth\/sign-out/);
  assert.match(login, /auth-centre/);
  assert.doesNotMatch(login, /verifyOtp|signInWithOtp|auth-email-start|site-callback/);
});

test("la session centre vit dans SecureStore, sans secret du site", async () => {
  const [session, contexte, accueil] = await Promise.all([
    lire(MOBILE + "src/lib/session.ts"),
    lire(MOBILE + "src/context/auth.tsx"),
    lire(MOBILE + "src/app/index.tsx"),
  ]);
  assert.match(session, /expo-secure-store/);
  assert.match(contexte, /session/);
  assert.match(accueil, /Bearer/);
  for (const contenu of [session, contexte, accueil]) {
    assert.doesNotMatch(contenu, /MGS_SITE_(?:KEY|SECRET)/);
  }
});
