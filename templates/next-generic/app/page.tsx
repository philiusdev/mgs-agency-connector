import Link from "next/link";

import { AgencyCredit } from "@/components/agency/AgencyCredit";
import { chargerModeleSite, normaliserNomSite } from "@/lib/site-starters";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const modele = chargerModeleSite(process.env.MGS_SITE_TYPE);
  const nomSite = normaliserNomSite(process.env.MGS_SITE_NAME);

  return (
    <div className="site-shell" data-modele={modele.theme}>
      <a className="site-skip-link" href="#contenu">Aller au contenu</a>

      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" className="site-brand" aria-label={`${nomSite}, accueil`}>
            <span className="site-brand-mark" aria-hidden="true">✦</span>
            <span className="site-brand-name">{nomSite}</span>
          </Link>
          <nav className="site-nav" aria-label="Navigation principale">
            <a href="#offre">Découvrir</a>
            <a href="#etapes">Démarche</a>
            <Link className="site-nav-admin" href="/connexion">
              Administration <span aria-hidden="true">↗</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenu" className="site-main">
        <section className="site-hero" aria-labelledby="titre-principal">
          <div className="site-hero-copy">
            <p className="site-kicker"><span className="site-kicker-dot" aria-hidden="true" />{modele.accroche}</p>
            <h1 id="titre-principal">{modele.titre}</h1>
            <p className="site-description">{modele.description}</p>
            <div className="site-hero-actions">
              <a className="site-button" href="#offre">
                {modele.ctaPrincipal} <span aria-hidden="true">↓</span>
              </a>
              <a className="site-button site-button--ghost" href="#etapes">{modele.ctaSecondaire}</a>
            </div>
            <ul className="site-points" aria-label="Points clés du modèle">
              {modele.points.map((point) => (
                <li key={point}><span className="site-point-mark" aria-hidden="true">✦</span>{point}</li>
              ))}
            </ul>
          </div>

          <aside className="site-preview" aria-label={`Aperçu graphique du modèle ${modele.libelle}`}>
            <div className="site-preview-top">
              <span className="site-preview-brand"><span aria-hidden="true">✦</span>{nomSite}</span>
              <span className="site-preview-badge">{modele.libelle}</span>
            </div>
            <ApercuVisuel modele={modele} />
            <div className="site-preview-content">
              <span className="site-preview-label">{modele.libelle}</span>
              <strong>{nomSite}</strong>
              <span className="site-preview-line" aria-hidden="true" />
              <span className="site-preview-line site-preview-line--short" aria-hidden="true" />
              <span className="site-preview-pill"><span aria-hidden="true">✦</span> Modèle à personnaliser</span>
            </div>
          </aside>
        </section>

        <section className="site-offer" id="offre" aria-labelledby="titre-offre">
          <div className="site-section-heading">
            <div>
              <p className="site-kicker">Le point de départ</p>
              <h2 id="titre-offre">{modele.sectionTitre}</h2>
            </div>
            <p>{modele.sectionDescription}</p>
          </div>
          <div className="site-card-grid">
            {modele.elements.map((element, index) => (
              <article className="site-card" key={element.titre}>
                <span className="site-card-top">
                  <span className="site-card-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="site-card-arrow" aria-hidden="true">↗</span>
                </span>
                <h3>{element.titre}</h3>
                <p>{element.description}</p>
              </article>
            ))}
          </div>
          <p className="site-note"><span aria-hidden="true">✦</span>{modele.note}</p>
        </section>

        <section className="site-steps" id="etapes" aria-labelledby="titre-etapes">
          <div className="site-steps-inner">
            <div className="site-steps-intro">
              <p className="site-kicker">La suite, en toute simplicité</p>
              <h2 id="titre-etapes">De cette base à votre univers.</h2>
              <p>Les contenus affichés sont des repères. Remplacez-les par les informations réelles de votre activité avant publication.</p>
            </div>
            <ol className="site-step-list">
              {modele.etapes.map((etape, index) => (
                <li key={etape.titre}>
                  <span className="site-step-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{etape.titre}</h3>
                    <p>{etape.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="site-contact" aria-labelledby="titre-contact">
          <div className="site-contact-inner">
            <div>
              <p className="site-kicker">{modele.finalKicker}</p>
              <h2 id="titre-contact">{modele.finalTitre}</h2>
              <p>{modele.finalDescription}</p>
            </div>
            <Link className="site-button site-button--light" href="/connexion">
              Accéder à l’administration <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div className="site-footer-brand-block">
            <span className="site-footer-brand">{nomSite}</span>
            <span className="site-footer-note">{modele.libelle} · modèle de départ à personnaliser</span>
          </div>
          <nav className="site-footer-nav" aria-label="Liens de pied de page">
            <a href="#offre">Découvrir</a>
            <a href="#etapes">Démarche</a>
            <Link href="/connexion">Administration</Link>
          </nav>
          <AgencyCredit />
        </div>
      </footer>
    </div>
  );
}

function ApercuVisuel({ modele }: { modele: ReturnType<typeof chargerModeleSite> }) {
  if (modele.theme === "boutique") {
    return (
      <div className="site-preview-shop" aria-hidden="true">
        <div className="site-shop-hero">
          <span className="site-shop-tag">Collection</span>
          <strong>Votre vitrine produit</strong>
          <span className="site-shop-pill">Catalogue à compléter</span>
        </div>
        <div className="site-shop-grid">
          <span className="site-shop-item">
            <span className="site-shop-thumb" />
            <span className="site-shop-name">Produit 01</span>
            <span className="site-shop-price">Prix à définir</span>
          </span>
          <span className="site-shop-item">
            <span className="site-shop-thumb" />
            <span className="site-shop-name">Produit 02</span>
            <span className="site-shop-price">Prix à définir</span>
          </span>
          <span className="site-shop-item site-shop-item--wide">
            <span className="site-shop-thumb" />
            <span className="site-shop-item-text">
              <span className="site-shop-name">Produit 03</span>
              <span className="site-shop-price">Prix à définir</span>
            </span>
          </span>
        </div>
      </div>
    );
  }

  if (modele.theme === "application") {
    return (
      <div className="site-preview-stage" aria-hidden="true">
        <div className="site-phone">
          <div className="site-phone-screen">
            <span className="site-phone-notch" />
            <span className="site-phone-head">
              <span>Espace client</span>
              <strong>Écran d’accueil</strong>
            </span>
            <span className="site-phone-card">
              <span>Tableau de bord</span>
              <strong>Vos informations ici</strong>
            </span>
            <span className="site-phone-rows">
              <span><i /><b /></span>
              <span><i /><b /></span>
              <span><i /><b /></span>
            </span>
            <span className="site-phone-lines">
              <span /><span /><span />
            </span>
            <span className="site-phone-dock"><i /><i /><i /></span>
          </div>
        </div>
      </div>
    );
  }

  if (modele.theme === "custom") {
    return (
      <div className="site-preview-board" aria-hidden="true">
        <div className="site-board-bar">
          <span /><span /><span />
          <b />
        </div>
        <div className="site-board-grid">
          {modele.elements.map((element, index) => (
            <div
              className={
                index === 0
                  ? "site-board-tile site-board-tile--accent"
                  : index === 2
                    ? "site-board-tile site-board-tile--wide"
                    : "site-board-tile"
              }
              key={element.titre}
            >
              <span className="site-board-label">Module 0{index + 1}</span>
              <strong>{element.titre}</strong>
              {index === 1 ? (
                <span className="site-board-bars"><i /><i /><i /><i /></span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="site-preview-art" aria-hidden="true">
      <span className="site-art-orbit site-art-orbit--one" />
      <span className="site-art-orbit site-art-orbit--two" />
      <span className="site-art-sun" />
      <span className="site-art-leaf site-art-leaf--one" />
      <span className="site-art-leaf site-art-leaf--two" />
      <span className="site-art-caption">Un espace<br />pour vos idées</span>
    </div>
  );
}
