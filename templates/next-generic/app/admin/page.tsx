import { redirect } from "next/navigation";

import { AgencyPanel } from "@/components/agency/AgencyPanel";
import { lireSessionAdmin } from "@/app/api/agency/_interne/securite";
import { loadAgencySpace } from "@/lib/agency/space";
import { chargerModeleSite, normaliserNomSite } from "@/lib/site-starters";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await lireSessionAdmin();
  if (!session.ok) redirect("/connexion");
  const space = await loadAgencySpace();
  const modele = chargerModeleSite(process.env.MGS_SITE_TYPE);
  const nomSite = normaliserNomSite(process.env.MGS_SITE_NAME);
  const nomAffiche = session.session.nom ?? session.session.email ?? "";

  return (
    <div className="site-shell site-admin" data-modele={modele.theme}>
      <a className="site-skip-link" href="#contenu-admin">Aller au contenu</a>
      <header className="site-header">
        <div className="site-header-inner">
          <a className="site-brand" href="/" aria-label={`${nomSite}, retour au site`}>
            <span className="site-brand-mark" aria-hidden="true">✦</span>
            <span className="site-brand-name">{nomSite}</span>
          </a>
          <div className="site-admin-actions">
            <a className="site-nav-admin" href="/">Voir le site <span aria-hidden="true">↗</span></a>
            <form action="/api/deconnexion" method="post">
              <button className="site-admin-logout" type="submit">Se déconnecter</button>
            </form>
          </div>
        </div>
      </header>

      <main id="contenu-admin" className="site-admin-main">
        <div className="site-admin-heading">
          <p className="site-kicker"><span className="site-kicker-dot" aria-hidden="true" />{modele.libelle}</p>
          <h1>Administration du site</h1>
          <p>
            {nomAffiche ? `Bonjour ${nomAffiche}. ` : ""}
            Gérez votre site et retrouvez votre espace agence ci-dessous.
          </p>
        </div>
        <AgencyPanel
          space={space}
          requesterName={session.session.nom ?? undefined}
          requesterEmail={session.session.email ?? undefined}
        />
      </main>
    </div>
  );
}
