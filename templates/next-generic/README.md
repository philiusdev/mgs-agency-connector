# Site Next.js générique MGS

Ce dossier est la racine d’un projet Next.js neuf, prêt à être personnalisé.
Le script `npm run template:sync` copie ici la version courante du connecteur
depuis le dépôt parent.

## Authentification et accès admin

La connexion passe uniquement par le centre de contrôle (API MGS, Better
Auth) — aucune configuration d'authentification externe sur le site. La page
`/connexion` demande un lien magique et un code OTP à 6 chiffres : le
formulaire poste sur `/api/connexion` (relais serveur vers
`POST /v1/auth/lien` du centre), puis vérifie le code via le relais
`/api/auth/*` monté par ce site. Le lien reçu par e-mail porte le jeton sur
`/admin?token=…` ; le proxy (`proxy.ts`) l'échange côté serveur avant tout
refus et redirige sans le jeton. Les cookies de session sont ceux du centre,
recopiés par les relais serveur : aucun secret n'est exposé au navigateur.

L'accès admin reste borné par `MGS_SITE_ADMIN_EMAILS` (adresses autorisées,
séparées par des virgules), relue à chaque accès au panneau `/admin` depuis
la session validée par le centre. Le compte doit exister au centre :
`connexion` ne crée jamais de compte.

## Variables du projet

Copiez `.env.example` dans `.env.local` pour le développement local. En
production, configurez les mêmes valeurs dans les variables secrètes du projet
d’hébergement. `MGS_SITE_SECRET` ne doit jamais être exposé avec le préfixe
`NEXT_PUBLIC_`.

Le déploiement automatique configure les variables MGS du site (voir la
liste exacte dans `.env.example`) et les identifiants propres au site. Il ne
publie pas le secret dans le dépôt.

## Santé et préparation métier

`/api/health` vérifie sans exposer de secret que l’identité et le type du site
sont configurés. Le centre de contrôle vérifie également la page d’accueil et
la présence de ce contrat sur chaque site actif. Un modèle de départ peut être
en ligne tout en restant incomplet : le catalogue, les paiements, les parcours
de l’application et les autres fonctions métier doivent être configurés pour
chaque client et ne sont pas déclarés opérationnels par cette sonde.

## Modèles de départ

Le projet adapte sa page d’accueil au type transmis par la plateforme :
boutique e-commerce, site vitrine ou plateforme personnalisée. Le nom public
du site est affiché depuis `MGS_SITE_NAME`, et `MGS_SITE_TYPE` choisit le
contenu de départ. Le modèle présente une structure à personnaliser ; il ne
crée pas de catalogue, de paiement, de formulaire métier ni de connexion à des
données inexistantes.

Le type « application/mobile » n’est pas encore généré automatiquement. Le
projet Next.js ne remplace pas un squelette Expo et ne doit pas être présenté
comme une application native.

La page d’accueil garde une structure responsive commune aux quatre types, avec
des accents visuels adaptés à la catégorie, un aperçu décoratif, les repères
propres au modèle et une liste de contrôle pour préparer les contenus. Ces
éléments restent éditoriaux : ils ne signalent pas qu’un panier, des formulaires
métier, des données ou des intégrations sont déjà actifs. Le style partagé se
trouve dans `app/site.css`.

## Personnalisation

Modifiez `app/page.tsx`, `app/site.css` et les métadonnées dans
`app/layout.tsx`. Le panneau agence est dans `/admin`, protégé par session et
par `MGS_SITE_ADMIN_EMAILS`.
