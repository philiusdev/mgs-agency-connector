import Link from "next/link";

import { lireSessionMgs } from "@/lib/mgs-api/session";
import { chargerModeleSite, normaliserNomSite } from "@/lib/site-starters";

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
  const modele = chargerModeleSite(process.env.MGS_SITE_TYPE);
  const nomSite = normaliserNomSite(process.env.MGS_SITE_NAME);
  const session = await lireSessionMgs().catch(() => null);
  const erreur = params.erreur ? (MESSAGES[params.erreur] ?? MESSAGES["echec-connexion"]) : null;

  return (
    <div className="site-auth-shell" data-modele={modele.theme}>
      <header className="site-auth-header">
        <Link href="/" className="site-brand" aria-label={`${nomSite}, accueil`}>
          <span className="site-brand-mark" aria-hidden="true">✦</span>
          <span className="site-brand-name">{nomSite}</span>
        </Link>
        <Link className="site-auth-home" href="/">Retour au site <span aria-hidden="true">↗</span></Link>
        <Link className="site-auth-home" href="/connexion">Connexion</Link>
      </header>

      <main className="site-auth-main">
        <section className="site-auth">
          {session ? (
            <>
              <p className="site-kicker"><span className="site-kicker-dot" aria-hidden="true" />Session active</p>
              <h1>Vous êtes déjà connecté</h1>
              <p className="site-auth-intro">{session.utilisateur.email}</p>
              <div className="site-auth-actions">
                <Link className="site-button" href="/admin">Ouvrir l’administration</Link>
                <Link className="site-button site-button--ghost" href="/">← Retour au site</Link>
              </div>
            </>
          ) : (
            <>
              <p className="site-kicker"><span className="site-kicker-dot" aria-hidden="true" />{modele.libelle}</p>
              <h1>Connexion administrateur</h1>
              <p className="site-auth-intro">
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
              <p className="site-auth-retour">
                <Link href="/">← Retour au site</Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
