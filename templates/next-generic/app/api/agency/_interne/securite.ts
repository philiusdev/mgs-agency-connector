// Contrôles que TOUTES les routes du connecteur refont à l'identique.
// Dossier `_interne` : le routeur Next l'ignore (segment privé), il n'existe
// donc aucune URL `/api/agency/_interne`. Aucun secret n'est lu ici.

import { NextResponse } from "next/server";
import { z } from "zod";

import { lireSessionMgs } from "@/lib/mgs-api/session";

/**
 * Les contrôles communs, réunis ici parce qu'ils doivent être IDENTIQUES
 * partout.
 *
 * L'identité vient de l'API MGS centrale (Better Auth), jamais du corps de la
 * requête. La session est validée par `GET /v1/me` ; un cookie refusé par
 * l'API ne donne aucun accès.
 */

export const ROLES_ADMINISTRATION: readonly string[] = ["admin"];

function emailEstAdministrateurConfigure(email: string | null): boolean {
  if (!email) return false;
  const adresses = process.env.MGS_SITE_ADMIN_EMAILS
    ?.split(",")
    .map((adresse) => adresse.trim().toLowerCase())
    .filter(Boolean);
  return Boolean(adresses?.length && adresses.includes(email.trim().toLowerCase()));
}

const NOM_MAX = 120;
const CONTROLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const BALISE = /<[a-zA-Z!/?]/;

export type SessionLue = {
  utilisateurId: string;
  email: string | null;
  nom: string | null;
  role: string | null;
};

export type MotifRefus = "non_connecte" | "technique" | "role";

export type ResultatSession =
  | { ok: true; session: SessionLue }
  | { ok: false; statut: 401 | 403; motif: MotifRefus; erreur: string };

const CONTROLE_SESSION = "Authentification indisponible. Réessayez dans un instant.";

export async function lireSession(): Promise<ResultatSession> {
  return lireSessionInterne(false);
}

export async function lireSessionAdmin(): Promise<ResultatSession> {
  return lireSessionInterne(true);
}

async function lireSessionInterne(exigerRole: boolean): Promise<ResultatSession> {
  let sessionMgs;
  try {
    sessionMgs = await lireSessionMgs();
  } catch (erreur) {
    console.error("[mgs-agency] Lecture de session impossible.", erreur);
    return { ok: false, statut: 401, motif: "technique", erreur: CONTROLE_SESSION };
  }

  if (!sessionMgs?.utilisateur?.id) {
    return { ok: false, statut: 401, motif: "non_connecte", erreur: "Connexion requise." };
  }

  const nomProfil = [sessionMgs.profil?.prenom, sessionMgs.profil?.nom]
    .filter(Boolean)
    .join(" ")
    .trim();
  const session: SessionLue = {
    utilisateurId: sessionMgs.utilisateur.id,
    email: sessionMgs.utilisateur.email?.trim() || null,
    nom: nomProfil || sessionMgs.utilisateur.nom?.trim() || null,
    role: null,
  };

  if (!exigerRole) return { ok: true, session };

  if (emailEstAdministrateurConfigure(session.email)) {
    return { ok: true, session: { ...session, role: "admin" } };
  }

  if (sessionMgs.administrateurPlateforme) {
    return { ok: true, session: { ...session, role: "admin" } };
  }

  return { ok: false, statut: 403, motif: "role", erreur: "Accès réservé à l’administration." };
}

export function nomDepuisEmail(email: string | null): string | null {
  if (!email || !email.includes("@")) return null;
  const partie = email.slice(0, email.indexOf("@")).replace(/[._\-+]+/g, " ").trim();
  return partie.length >= 2 ? partie.slice(0, NOM_MAX) : null;
}

export function texte(libelle: string, min: number, max: number, multiligne = false) {
  return z
    .string({ error: `${libelle} est obligatoire.` })
    .transform((valeur) => {
      const sansControle = valeur.replace(CONTROLE, "");
      if (!multiligne) return sansControle.replace(/\s+/g, " ").trim();
      return sansControle
        .replace(/[^\S\r\n]+/g, " ")
        .replace(/[ \t]*\r?\n[ \t]*/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    })
    .pipe(
      z
        .string()
        .min(min, `${libelle} : ${min} caractères minimum.`)
        .max(max, `${libelle} : ${max} caractères au maximum.`)
        .refine((valeur) => !BALISE.test(valeur), `${libelle} : les balises ne sont pas acceptées.`),
    );
}

export function normaliserTelephoneBurkinabe(valeur: string): string | null {
  if (!/^[+\d][\d\s.-]{7,23}$/.test(valeur)) return null;
  let chiffres = valeur.replace(/\D/g, "");
  if (chiffres.startsWith("00226")) chiffres = chiffres.slice(5);
  else if (chiffres.length === 11 && chiffres.startsWith("226")) chiffres = chiffres.slice(3);
  else if (chiffres.length === 9 && chiffres.startsWith("0")) chiffres = chiffres.slice(1);
  if (!/^[2567]\d{7}$/.test(chiffres)) return null;
  return `+226 ${chiffres.slice(0, 2)} ${chiffres.slice(2, 4)} ${chiffres.slice(4, 6)} ${chiffres.slice(6, 8)}`;
}

type Probleme = { path?: readonly PropertyKey[]; message?: string };

export function premierMessage(problemes: readonly Probleme[], repli: string): string {
  const premier = problemes[0];
  const message = typeof premier?.message === "string" ? premier.message.trim() : "";
  return message || repli;
}

export function champsEnErreur(problemes: readonly Probleme[]): string[] {
  const champs = problemes
    .map((probleme) => (probleme.path ?? []).map(String).join("."))
    .filter(Boolean);
  return [...new Set(champs)];
}

export function repErreur(
  erreur: string,
  statut: number,
  champs: string[] = [],
  entetes?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error: erreur, champs },
    entetes ? { status: statut, headers: entetes } : { status: statut },
  );
}

export function repRefus(refus: { ok: false; statut: 401 | 403; erreur: string }): NextResponse {
  return repErreur(refus.erreur, refus.statut, []);
}

export const ENTETE_REVALIDATION = "x-mgs-revalidate";
const ENTETE_MAX = 40;

export function origineDuSite(): string | null {
  const saisie = process.env.MGS_WEBSITE_URL?.trim();
  if (!saisie) return null;
  try {
    const url = new URL(saisie);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export type VerdictOrigine = { ok: true } | { ok: false; erreur: string };

export function verifierOriginePost(request: Request): VerdictOrigine {
  const origineBrute = request.headers.get("origin");
  const site = origineDuSite();
  const origine = normaliserOrigine(origineBrute);

  if (origine && site && origine !== site) {
    return { ok: false, erreur: "Origine non autorisée." };
  }
  if (origine && site) return { ok: true };

  const marqueur = request.headers.get(ENTETE_REVALIDATION);
  if (typeof marqueur === "string" && marqueur.trim().length > 0 && marqueur.length <= ENTETE_MAX) {
    return { ok: true };
  }
  return {
    ok: false,
    erreur: "Origine non vérifiable. Appelez cette route avec un en-tête X-MGS-Revalidate.",
  };
}

function normaliserOrigine(brute: string | null): string | null {
  if (!brute || brute.length > 200) return null;
  try {
    const url = new URL(brute);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}
