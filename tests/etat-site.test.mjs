import { test } from "node:test";
import assert from "node:assert/strict";

import { analyserEtatSite, lireSlugSite } from "../lib/etat-site.ts";

test("analyserEtatSite ne ferme que sur un booléen explicite", () => {
  assert.deepEqual(analyserEtatSite({ bloque: true }), { bloque: true });
  assert.deepEqual(analyserEtatSite({ bloque: false }), { bloque: false });
  assert.equal(analyserEtatSite({ bloque: "true" }), null);
  assert.equal(analyserEtatSite({ bloque: 1 }), null);
  assert.equal(analyserEtatSite({}), null);
  assert.equal(analyserEtatSite(null), null);
  assert.equal(analyserEtatSite(undefined), null);
  assert.equal(analyserEtatSite([{ bloque: true }]), null);
  assert.equal(analyserEtatSite("bloque"), null);
});

test("lireSlugSite rend null quand le slug est absent ou vide (aucun blocage)", () => {
  delete process.env.MGS_SITE_SLUG;
  assert.equal(lireSlugSite(), null);
  process.env.MGS_SITE_SLUG = "   ";
  assert.equal(lireSlugSite(), null);
  process.env.MGS_SITE_SLUG = "  mon-site  ";
  assert.equal(lireSlugSite(), "mon-site");
  delete process.env.MGS_SITE_SLUG;
});
