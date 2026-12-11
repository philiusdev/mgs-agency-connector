import "server-only";

import { mgsFetch } from "./server";

export type SessionMgs = {
  utilisateur: {
    id: string;
    email: string;
    nom: string;
    emailVerifie: boolean;
    image: string | null;
  };
  profil: { prenom: string | null; nom: string | null; telephone: string | null } | null;
  memberships: Array<{ tenantId: string; slug: string; nom: string; role: string }>;
  administrateurPlateforme: boolean;
};

export async function lireSessionMgs(): Promise<SessionMgs | null> {
  const reponse = await mgsFetch<SessionMgs>("/v1/me");
  if (reponse.ok && reponse.data) return reponse.data;
  if (reponse.ok) {
    throw new Error("Session MGS illisible (reponse sans donnees).");
  }
  // 401/403 : visiteur reellement anonyme ou session refusee -> null.
  // Tout autre echec (503, reseau) est leve : l'appelant qui lit une session
  // pour autoriser (securite du connecteur) le traduit en refus « technique »
  // explicite, jamais en « non connecte ». Les pages publiques attrapent
  // l'erreur et retombent sur le formulaire de connexion.
  if (reponse.statut === 401 || reponse.statut === 403) return null;
  throw new Error(reponse.erreur || "Session MGS illisible.");
}

export function prenomDepuisNom(nom: string | null | undefined): string | null {
  const valeur = nom?.trim();
  if (!valeur) return null;
  return valeur.split(/\s+/)[0] || null;
}
