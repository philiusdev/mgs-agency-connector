export type ConfigurationMobile = {
  websiteUrl: string;
  apiUrl: string;
};

const websiteUrl = process.env.EXPO_PUBLIC_WEBSITE_URL?.replace(/\/+$/, "");

export async function chargerConfiguration(): Promise<ConfigurationMobile> {
  if (!websiteUrl) {
    throw new Error("L’URL du site n’est pas configurée pour cette application.");
  }

  let siteOrigin: URL;
  try {
    siteOrigin = new URL(websiteUrl);
  } catch {
    throw new Error("L’URL du site n’est pas valide.");
  }
  if (
    siteOrigin.protocol !== "https:" ||
    siteOrigin.username ||
    siteOrigin.password ||
    siteOrigin.pathname !== "/" ||
    siteOrigin.search ||
    siteOrigin.hash
  ) {
    throw new Error("L’application exige l’URL HTTPS publique du site.");
  }

  const response = await fetch(`${siteOrigin.origin}/api/mobile/config`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error("La configuration du site est momentanément indisponible.");
  }

  const result: unknown = await response.json().catch(() => null);
  if (!result || typeof result !== "object") {
    throw new Error("La configuration reçue du site est invalide.");
  }

  // Seule l'URL de l'API centre est livrée au mobile (route
  // `/api/mobile/config` du site, variables serveur `MGS_API_URL` /
  // `MGS_SITE_ID` du site) : la connexion se fait directement auprès du
  // centre, aucun secret du site ne descend dans l'application.
  const value = result as Record<string, unknown>;
  if (typeof value.api_url !== "string") {
    throw new Error("La configuration de connexion du site est incomplète.");
  }
  let apiOrigin: URL;
  try {
    apiOrigin = new URL(value.api_url);
  } catch {
    throw new Error("La configuration de connexion du site est invalide.");
  }
  if (
    apiOrigin.protocol !== "https:" ||
    apiOrigin.username ||
    apiOrigin.password ||
    apiOrigin.pathname !== "/" ||
    apiOrigin.search ||
    apiOrigin.hash
  ) {
    throw new Error("La configuration de connexion du site est invalide.");
  }

  return {
    websiteUrl: siteOrigin.origin,
    apiUrl: apiOrigin.origin,
  };
}
