import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { AgencyFloatingButton } from "@/components/agency/AgencyFloatingButton";
import { loadPublicAgencySpace } from "@/lib/agency/space";
import { chargerModeleSite, normaliserNomSite } from "@/lib/site-starters";

import "../components/agency.css";
import "./site.css";

export function generateMetadata(): Metadata {
  const modele = chargerModeleSite(process.env.MGS_SITE_TYPE);
  const nomSite = normaliserNomSite(process.env.MGS_SITE_NAME);
  const urlSite = lireUrlSite(process.env.MGS_WEBSITE_URL);

  return {
    title: `${nomSite} · ${modele.libelle}`,
    description: modele.description,
    ...(urlSite
      ? {
          metadataBase: urlSite,
          alternates: { canonical: "/" },
        }
      : {}),
    openGraph: {
      type: "website",
      locale: "fr_FR",
      siteName: nomSite,
      title: `${nomSite} · ${modele.libelle}`,
      description: modele.description,
      ...(urlSite
        ? {
            images: [{
              url: "/opengraph-image",
              width: 1200,
              height: 630,
              alt: `${nomSite} — ${modele.libelle}`,
            }],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${nomSite} · ${modele.libelle}`,
      description: modele.description,
      ...(urlSite ? { images: ["/opengraph-image"] } : {}),
    },
  };
}

function lireUrlSite(valeur: string | undefined): URL | undefined {
  if (!valeur) return undefined;
  try {
    const url = new URL(valeur);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    url.search = "";
    url.hash = "";
    return url;
  } catch {
    return undefined;
  }
}

// Pages où le bouton flottant ne doit jamais apparaître : l'administration
// (l'agence y a déjà son panneau, et y montrer une porte publique brouillerait
// les deux accès) et les pages d'authentification/connexion. Le chemin vient
// de l'en-tête posé par `proxy.ts`, jamais d'une valeur envoyée par le visiteur.
const CHEMINS_SANS_BOUTON = ["/admin", "/connexion", "/login", "/auth"];

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const chemin = (await headers()).get("x-mgs-chemin") ?? "/";
  const boutonMasque = CHEMINS_SANS_BOUTON.some((prefixe) => chemin.startsWith(prefixe));
  // Mode PUBLIC uniquement : identité, prestations et offres — jamais
  // l'espace admin complet, dont l'abonnement, les demandes et les factures
  // finiraient sérialisés dans le HTML de chaque page publique. La plateforme
  // muette rend `null` et le bouton ne s'affiche pas, sans casser la page.
  // Le blocage d'abonnement, lui, est déjà tranché en amont par `proxy.ts` :
  // page bloquée = page d'indisponibilité, le layout n'est pas rendu.
  const espacePublic = boutonMasque ? null : await loadPublicAgencySpace();
  return (
    <html lang="fr">
      <body>
        {children}
        {boutonMasque ? null : <AgencyFloatingButton mode="public" space={espacePublic} />}
      </body>
    </html>
  );
}
