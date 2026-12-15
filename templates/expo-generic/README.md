# Modèle mobile Expo MGS

Le dossier `mobile/` contient une application Android de départ avec connexion par code e-mail (OTP) directement auprès du centre MGS (Better Auth), jeton de session stocké dans SecureStore et lecture du connecteur MGS par une route serveur Next.js. Les secrets `MGS_SITE_KEY` et `MGS_SITE_SECRET` restent dans les variables Vercel et ne sont jamais intégrés à l’APK.

Après création du dépôt client et déploiement du site Vercel, ouvrir **Actions → Build client Android APK → Run workflow** dans le dépôt généré. Le workflow produit un APK de débogage installable, disponible comme artefact GitHub pendant 14 jours. Il n’utilise pas EAS Build et ne publie rien sur Play Store.

Pour lancer l’application en local, copier `.env.example` vers `.env.local` et remplacer l’URL par celle du site Vercel du client. L’API du site fournit alors l’URL de l’API centre (`api_url`, lue depuis les variables serveur `MGS_API_URL` / `MGS_SITE_ID` du site) ; aucune clé d’administration ni secret du site ne doit être ajouté dans l’application. Le jeton de session centre est présenté en `Bearer` à la passerelle du site (`/api/mobile/agency`), qui le valide auprès du centre et ne laisse passer que les administrateurs configurés du site.

L’écran de départ affiche l’identité, les prestations, offres, demandes et l’état du connecteur. Les écrans et parcours métier propres au client restent à personnaliser avant une mise en production.
