export type TypeSiteModele = "boutique" | "vitrine" | "custom" | "application";

type ElementModele = {
  titre: string;
  description: string;
};

type ModeleSite = {
  theme: TypeSiteModele;
  palette: { fond: string; accent: string; texte: string };
  libelle: string;
  accroche: string;
  titre: string;
  description: string;
  ctaPrincipal: string;
  ctaSecondaire: string;
  points: readonly string[];
  sectionTitre: string;
  sectionDescription: string;
  elements: readonly ElementModele[];
  note: string;
  etapes: readonly ElementModele[];
  finalKicker: string;
  finalTitre: string;
  finalDescription: string;
};

// Un modèle par type de site. Les textes décrivent une structure à
// personnaliser : aucun catalogue, paiement, formulaire ni donnée client n'est
// annoncé comme actif tant que le site n'a pas été adapté.
const MODELES_SITE: Record<TypeSiteModele, ModeleSite> = {
  boutique: {
    theme: "boutique",
    palette: { fond: "#fbf3ea", accent: "#96482a", texte: "#3b2318" },
    libelle: "Boutique e-commerce",
    accroche: "Boutique en ligne · modèle de départ",
    titre: "Une boutique claire, prête pour vos produits.",
    description:
      "Présentez votre marque et préparez votre catalogue. Les produits, les prix, le stock, le panier et le paiement restent à configurer avant toute vente.",
    ctaPrincipal: "Découvrir la vitrine",
    ctaSecondaire: "Voir les étapes",
    points: ["Vitrine produit à remplir", "Parcours d’achat à configurer", "Compatible mobile"],
    sectionTitre: "Les bases de votre boutique",
    sectionDescription:
      "Une structure visuelle prête à recevoir vos vrais produits et vos règles de vente.",
    elements: [
      { titre: "Votre catalogue", description: "Ajoutez les produits, leurs photos, leurs prix et leur disponibilité." },
      { titre: "Vos collections", description: "Organisez les catégories et mettez en avant vos nouveautés." },
      { titre: "Vos commandes", description: "Configurez le panier, la livraison et le paiement avant l’ouverture." },
    ],
    note: "Aucun produit ni paiement réel n’est préconfiguré.",
    etapes: [
      { titre: "Choisissez votre univers", description: "Palette, typographie, ambiance : adaptez le modèle à votre marque." },
      { titre: "Ajoutez vos produits", description: "Renseignez les fiches, les photos, les prix et les stocks réels." },
      { titre: "Ouvrez votre boutique", description: "Configurez le panier, la livraison et le paiement, puis testez chaque parcours." },
    ],
    finalKicker: "Espace propriétaire",
    finalTitre: "Votre boutique n’attend plus que vos produits.",
    finalDescription:
      "Connectez-vous à l’espace d’administration pour poursuivre la personnalisation et garder votre site à jour.",
  },
  vitrine: {
    theme: "vitrine",
    palette: { fond: "#f1f3ec", accent: "#2f6b53", texte: "#1f2d27" },
    libelle: "Site vitrine",
    accroche: "Site vitrine · modèle de départ",
    titre: "Votre savoir-faire mérite une belle vitrine.",
    description:
      "Présentez votre activité, vos services et vos réalisations dans une structure simple à personnaliser.",
    ctaPrincipal: "Découvrir la structure",
    ctaSecondaire: "Voir les étapes",
    points: ["Présentation claire", "Sections prêtes à adapter", "Compatible mobile"],
    sectionTitre: "Une présentation qui vous ressemble",
    sectionDescription:
      "Remplacez ces exemples par votre histoire, vos prestations et vos coordonnées.",
    elements: [
      { titre: "Votre activité", description: "Expliquez clairement qui vous êtes et ce que vous proposez." },
      { titre: "Vos services", description: "Décrivez vos prestations avec des informations vérifiées." },
      { titre: "Vos réalisations", description: "Ajoutez des projets et des photos dont vous détenez les droits." },
    ],
    note: "Ajoutez vos coordonnées et vérifiez les formulaires avant publication.",
    etapes: [
      { titre: "Racontez votre activité", description: "Remplacez les textes de départ par votre histoire, vos valeurs et vos mots." },
      { titre: "Détaillez vos prestations", description: "Ajoutez vos services, vos tarifs vérifiés et vos réalisations dont vous détenez les droits." },
      { titre: "Publiez vos coordonnées", description: "Vérifiez les liens et les mentions utiles, puis testez le parcours sur mobile." },
    ],
    finalKicker: "Espace propriétaire",
    finalTitre: "Faites-en un site qui vous ressemble.",
    finalDescription:
      "Vous gérez ce site ? Retrouvez l’espace d’administration pour poursuivre la personnalisation.",
  },
  custom: {
    theme: "custom",
    palette: { fond: "#eef3f6", accent: "#2f5d78", texte: "#172833" },
    libelle: "Plateforme personnalisée",
    accroche: "Plateforme personnalisée · point de départ",
    titre: "Une base claire pour construire votre plateforme.",
    description:
      "Commencez par présenter votre service, puis développez les parcours et les outils adaptés à vos besoins réels.",
    ctaPrincipal: "Découvrir la structure",
    ctaSecondaire: "Voir les étapes",
    points: ["Espaces à définir", "Parcours à construire", "Connexion sécurisée incluse"],
    sectionTitre: "Construisez votre expérience",
    sectionDescription:
      "Ces blocs sont des repères de conception, pas des fonctions métier déjà connectées.",
    elements: [
      { titre: "Vos espaces", description: "Définissez les profils et les informations accessibles à chacun." },
      { titre: "Vos parcours", description: "Décrivez les étapes utiles avant de connecter vos données." },
      { titre: "Vos intégrations", description: "Ajoutez vos services externes après avoir défini leurs accès." },
    ],
    note: "Aucune donnée métier ni intégration externe n’est préconfigurée.",
    etapes: [
      { titre: "Définissez les espaces", description: "Listez les profils, leurs droits et les informations qu’ils manipulent." },
      { titre: "Décrivez les parcours", description: "Tracez les étapes utiles et les validations attendues avant de coder." },
      { titre: "Branchez vos services", description: "Connectez vos données et vos outils externes, puis vérifiez chaque accès." },
    ],
    finalKicker: "Espace propriétaire",
    finalTitre: "Construisons votre plateforme, étape par étape.",
    finalDescription:
      "Retrouvez l’espace d’administration pour suivre votre site et échanger sur les prochaines étapes.",
  },
  application: {
    theme: "application",
    palette: { fond: "#f2eff9", accent: "#594a91", texte: "#241f36" },
    libelle: "Application mobile",
    accroche: "Application Android Expo · modèle de départ",
    titre: "Une base mobile prête à personnaliser.",
    description:
      "Le dépôt inclut une application Android Expo, une connexion client et une passerelle MGS côté serveur. Les écrans métier restent à adapter à votre client.",
    ctaPrincipal: "Découvrir l’application",
    ctaSecondaire: "Voir les étapes",
    points: ["Application Expo incluse", "Connexion par code e-mail", "APK de test manuel"],
    sectionTitre: "Votre application de départ",
    sectionDescription:
      "Le site Vercel héberge la passerelle sécurisée ; le build Android installable est produit à la demande depuis GitHub Actions.",
    elements: [
      { titre: "Application Expo", description: "Connexion client, tableau de bord de départ et navigation Android sont inclus." },
      { titre: "Connecteur MGS", description: "Les appels sont vérifiés côté serveur ; les clés du connecteur ne sont jamais dans l’APK." },
      { titre: "APK Android", description: "Lancez le workflow manuel GitHub pour télécharger un APK de test installable." },
    ],
    note: "Le modèle ne publie pas l’application sur Play Store et ne remplace pas la personnalisation métier.",
    etapes: [
      { titre: "Vérifiez la configuration", description: "Confirmez l’adresse du site Vercel et les variables du connecteur côté serveur." },
      { titre: "Adaptez les écrans", description: "Personnalisez l’accueil et la connexion, puis branchez les parcours métier de votre client." },
      { titre: "Générez un APK de test", description: "Lancez le workflow GitHub manuel, installez l’artefact et testez sur un appareil Android." },
    ],
    finalKicker: "Espace propriétaire",
    finalTitre: "Votre application prend vie à partir d’ici.",
    finalDescription:
      "L’espace d’administration permet de suivre le site passerelle et de retrouver votre espace agence.",
  },
};

export function chargerModeleSite(type: string | undefined): ModeleSite {
  if (type && Object.hasOwn(MODELES_SITE, type)) {
    return MODELES_SITE[type as TypeSiteModele];
  }
  return MODELES_SITE.vitrine;
}

export function normaliserNomSite(nom: string | undefined): string {
  const valeur = nom?.trim();
  return valeur && valeur.length <= 120 ? valeur : "Votre marque";
}
