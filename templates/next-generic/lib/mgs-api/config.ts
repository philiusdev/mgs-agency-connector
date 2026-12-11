import "server-only";

const LOCAL_API = "http://localhost:4000";

function normaliserUrl(url: string | undefined): string | null {
  const valeur = url?.trim();
  if (!valeur) return null;
  return valeur.replace(/\/+$/, "");
}

export function apiInterneUrl(): string {
  return (
    normaliserUrl(process.env.MGS_API_INTERNAL_URL) ??
    normaliserUrl(process.env.MGS_API_URL) ??
    normaliserUrl(
      process.env.NEXT_PUBLIC_MGS_API_URL?.startsWith("http")
        ? process.env.NEXT_PUBLIC_MGS_API_URL
        : undefined,
    ) ??
    LOCAL_API
  );
}


