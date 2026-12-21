export type TypeSiteModele = "boutique" | "vitrine" | "custom" | "application";
export type ModuleCmsModele =
  | "pages"
  | "seo"
  | "medias"
  | "catalogue"
  | "commandes"
  | "reglages_boutique"
  | "reglages_application";

type ElementModele = {
  titre: string;
  description: string;
};

type ModeleSite = {
  theme: TypeSiteModele;
  modules: readonly ModuleCmsModele[];
  palette: { fond: string; accent: string; texte: string };
  libelle: string;
  accroche: string;
  titre: string;
  description: string;
  sectionTitre: string;
  sectionDescription: string;
  elements: readonly ElementModele[];
  note: string;
};

const MODELES_SITE: Record<TypeSiteModele, ModeleSite> = {
  boutique: {
    theme: "boutique",
    modules: ["pages", "seo", "medias", "catalogue", "commandes", "reglages_boutique"],
    palette: { fond: "#f5ece4", accent: "#94583b", texte: "#633b2a" },
    libelle: "Boutique e-commerce",
    accroche: "Boutique en ligne · modèle de départ",
    titre: "Une boutique claire, prête pour vos produits.",
    description:
      "Présentez votre marque et préparez votre catalogue. Les produits, les prix, le stock, le panier et le paiement restent à configurer avant toute vente.",
    sectionTitre: "Les bases de votre boutique",
    sectionDescription:
      "Une structure visuelle prête à recevoir vos vrais produits et vos règles de vente.",
    elements: [
      { titre: "Votre catalogue", description: "Ajoutez les produits, leurs photos, leurs prix et leur disponibilité." },
      { titre: "Vos collections", description: "Organisez les catégories et mettez en avant vos nouveautés." },
      { titre: "Vos commandes", description: "Configurez le panier, la livraison et le paiement avant l’ouverture." },
    ],
    note: "Aucun produit ni paiement réel n’est préconfiguré.",
  },
  vitrine: {
    theme: "vitrine",
    modules: ["pages", "seo", "medias"],
    palette: { fond: "#eff2eb", accent: "#356b55", texte: "#244b3b" },
    libelle: "Site vitrine",
    accroche: "Site vitrine · modèle de départ",
    titre: "Votre savoir-faire mérite une belle vitrine.",
    description:
      "Présentez votre activité, vos services et vos réalisations dans une structure simple à personnaliser.",
    sectionTitre: "Une présentation qui vous ressemble",
    sectionDescription:
      "Remplacez ces exemples par votre histoire, vos prestations et vos coordonnées.",
    elements: [
      { titre: "Votre activité", description: "Expliquez clairement qui vous êtes et ce que vous proposez." },
      { titre: "Vos services", description: "Décrivez vos prestations avec des informations vérifiées." },
      { titre: "Vos réalisations", description: "Ajoutez des projets et des photos dont vous détenez les droits." },
    ],
    note: "Ajoutez vos coordonnées et vérifiez les formulaires avant publication.",
  },
  custom: {
    theme: "custom",
    modules: [],
    palette: { fond: "#eaf0f3", accent: "#42637a", texte: "#2b4659" },
    libelle: "Plateforme personnalisée",
    accroche: "Plateforme personnalisée · point de départ",
    titre: "Une base claire pour construire votre plateforme.",
    description:
      "Commencez par présenter votre service, puis développez les parcours et les outils adaptés à vos besoins réels.",
    sectionTitre: "Construisez votre expérience",
    sectionDescription:
      "Ces blocs sont des repères de conception, pas des fonctions métier déjà connectées.",
    elements: [
      { titre: "Vos espaces", description: "Définissez les profils et les informations accessibles à chacun." },
      { titre: "Vos parcours", description: "Décrivez les étapes utiles avant de connecter vos données." },
      { titre: "Vos intégrations", description: "Ajoutez vos services externes après avoir défini leurs accès." },
    ],
    note: "Aucune donnée métier ni intégration externe n’est préconfigurée.",
  },
  application: {
    theme: "application",
    modules: ["pages", "seo", "medias", "reglages_application"],
    palette: { fond: "#efedf6", accent: "#60558a", texte: "#443b68" },
    libelle: "Application mobile",
    accroche: "Application Android Expo · modèle de départ",
    titre: "Une base mobile prête à personnaliser.",
    description:
      "Le dépôt inclut une application Android Expo, une connexion client et une passerelle MGS côté serveur. Les écrans métier restent à adapter à votre client.",
    sectionTitre: "Votre application de départ",
    sectionDescription:
      "Le site Vercel héberge la passerelle sécurisée ; le build Android installable est produit à la demande depuis GitHub Actions.",
    elements: [
      { titre: "Application Expo", description: "Connexion client, tableau de bord de départ et navigation Android sont inclus." },
      { titre: "Connecteur MGS", description: "Les appels sont vérifiés côté serveur ; les clés du connecteur ne sont jamais dans l’APK." },
      { titre: "APK Android", description: "Lancez le workflow manuel GitHub pour télécharger un APK de test installable." },
    ],
    note: "Le modèle ne publie pas l’application sur Play Store et ne remplace pas la personnalisation métier.",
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
