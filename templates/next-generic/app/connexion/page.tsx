import Link from "next/link";

import { lireSessionMgs } from "@/lib/mgs-api/session";

import { ConnexionForm } from "./form";

export const dynamic = "force-dynamic";

const MESSAGES: Record<string, string> = {
  "lien-invalide": "Ce lien n’est plus valable. Demandez-en un nouveau.",
  "echec-connexion": "La connexion a échoué. Demandez un nouveau lien.",
  auth_callback: "Ce lien est incomplet ou expiré. Demandez-en un nouveau.",
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; deconnexion?: string }>;
}) {
  const params = await searchParams;
  const session = await lireSessionMgs().catch(() => null);

  if (session) {
    return (
      <main className="site-auth">
        <h1>Vous êtes déjà connecté</h1>
        <p>{session.utilisateur.email}</p>
        <p>
          <Link href="/admin">Ouvrir l’administration</Link>
        </p>
        <p>
          <Link href="/">← Retour au site</Link>
        </p>
      </main>
    );
  }

  const erreur = params.erreur ? (MESSAGES[params.erreur] ?? MESSAGES["echec-connexion"]) : null;

  return (
    <main className="site-auth">
      <h1>Connexion administrateur</h1>
      <p>
        Entrez votre adresse e-mail : un lien sécurisé et un code à 6 chiffres
        (OTP, valable 10 minutes) vous seront envoyés pour accéder à
        l’administration du site.
      </p>
      {params.deconnexion === "1" && (
        <p className="site-message" role="status">
          Vous êtes déconnecté.
        </p>
      )}
      {erreur && (
        <p className="site-message" role="alert">
          {erreur}
        </p>
      )}
      <ConnexionForm />
      <p>
        <Link href="/">← Retour au site</Link>
      </p>
    </main>
  );
}
