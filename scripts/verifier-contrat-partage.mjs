import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Verifie que la copie du contrat partage est identique, au caractere pres, a
 * la source de la plateforme.
 *
 * Pourquoi ce script existe : le contrat porte les libelles, prix, statuts et
 * la disponibilite du bouton flottant que l'agent, la plateforme et les sites
 * clients affichent. Une divergence silencieuse fait dire « En attente de
 * devis » a un client et « Devis en cours » a un autre, pour le meme objet.
 * La parade n'est pas la relecture : c'est la comparaison automatique, qui
 * echoue des qu'un mot change.
 *
 * Ou se trouve la source, selon le contexte :
 *  - en local, le depot-plateforme est un voisin du depot-ci ;
 *  - en CI, le depot-plateforme n'est pas la : la source publiee est lue par
 *    l'API GitHub, avec le jeton du depot (la dependance est privee, l'URL
 *    brute ne rend rien).
 * Dans les deux cas, la source comparee est la meme : la version publiee de
 * `lib/agency-shared-contract.ts` du depot-plateforme.
 */
const racine = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const copie = join(racine, "lib", "agency", "contrat-partage.ts");

const SOURCES_LOCALES = [
  join(racine, "..", "plateforme-mindgraphixsolution", "lib", "agency-shared-contract.ts"),
  join(racine, "..", "..", "plateforme-mindgraphixsolution", "lib", "agency-shared-contract.ts"),
];

const DEPOT_SOURCE = "philiusdev/plateforme-mindgraphixsolution";
const BRANCHE = process.env.MGS_CONTRAT_BRANCHE ?? "master";
const CHEMIN_SOURCE = "lib/agency-shared-contract.ts";

function lireSource() {
  const chemin = SOURCES_LOCALES.find((candidat) => existsSync(candidat));
  if (chemin) {
    return { contenu: readFileSync(chemin, "utf8"), origine: chemin };
  }

  // Pas de voisin local : on lit la source publiee. C'est le cas de la CI, ou
  // chaque depot est clone isolement. Le depot est prive : l'API GitHub avec
  // le jeton du depot est la seule voie, l'URL brute rend un 404.
  try {
    // En CI, le jeton arrive dans MGS_GITHUB_TOKEN ; `gh` attend GH_TOKEN.
    // On ne lit jamais le jeton depuis le disque : il vient de l'environnement.
    const environnement = { ...process.env };
    if (process.env.MGS_GITHUB_TOKEN) {
      environnement.GH_TOKEN = process.env.MGS_GITHUB_TOKEN;
    }
    const sortie = execFileSync(
      "gh",
      ["api", `repos/${DEPOT_SOURCE}/contents/${CHEMIN_SOURCE}?ref=${BRANCHE}`, "--jq", ".content"],
      { encoding: "utf8", env: environnement },
    );
    const contenu = Buffer.from(sortie.trim(), "base64").toString("utf8");
    if (!contenu.includes("Contrat partage")) {
      throw new Error("la reponse ne contient pas le contrat partage");
    }
    return { contenu, origine: `${DEPOT_SOURCE}@${BRANCHE}:${CHEMIN_SOURCE}` };
  } catch (erreur) {
    console.error(
      `Source introuvable : ni voisin local, ni source publiee.\n  Cherche : ${SOURCES_LOCALES.join("\n            ")}\n  Publication : ${DEPOT_SOURCE}@${BRANCHE}:${CHEMIN_SOURCE}\n  Erreur : ${erreur.message}`,
    );
    process.exit(1);
  }
}

const { contenu: sourceLue, origine } = lireSource();
const copieLue = readFileSync(copie, "utf8");

// Le bandeau de 21 lignes precede le corps dans CHAQUE fichier : la source
// (plateforme) et la copie (connecteur) ont chacune leur bandeau de 21 lignes.
// Au-dela, tout doit etre l'original au caractere pres.
const LIGNES_BANDEAU = 21;
const corpsCopie = copieLue.split("\n").slice(LIGNES_BANDEAU).join("\n");
const corpsSource = sourceLue.split("\n").slice(LIGNES_BANDEAU).join("\n");

if (corpsCopie !== corpsSource) {
  const lignesCopie = corpsCopie.split("\n");
  const lignesSource = sourceLue.split("\n");
  const ecarts = [];
  for (let i = 0; i < Math.max(lignesCopie.length, lignesSource.length); i += 1) {
    if (lignesCopie[i] !== lignesSource[i]) {
      ecarts.push(
        `  ligne ${LIGNES_BANDEAU + i + 1}\n    copie  : ${lignesCopie[i] ?? "(absente)"}\n    source : ${lignesSource[i] ?? "(absente)"}`,
      );
    }
  }
  console.error("Divergence du contrat partagé :");
  console.error(ecarts.join("\n"));
  console.error(`\nSource comparée : ${origine}`);
  console.error(
    "\nOn corrige la source (plateforme-mindgraphixsolution/lib/agency-shared-contract.ts),",
  );
  console.error("puis on recopie. Jamais l'inverse.");
  process.exit(1);
}

console.log("Parité parfaite : le contrat partagé est identique à sa source.");
