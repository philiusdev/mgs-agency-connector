# Installer le connecteur MindGraphixSolution sur un site client

Ce guide explique comment intégrer le connecteur à un projet de site client déjà créé.
Il ne concerne que le **Système A** (le lien boutique ↔ agence). Il ne dit rien
du MGS Account, qui est un système totally séparé.

**Installer ou copier le connecteur ne crée pas un site client.** Il ne crée ni
tenant/site dans la plateforme, ni projet client, ni compte ou profil
administrateur, ni variables d’environnement, ni déploiement. Ces opérations
sont distinctes et doivent être terminées explicitement.

Pour un site web **Next.js générique**, la console MGS peut automatiser ces
opérations lorsqu’elle est configurée : espace/site, dépôt GitHub privé à
partir du gabarit, projet Vercel, variables serveur et invitation du premier
administrateur. Les liens de connexion passent par un callback MGS fixe,
qui retrouve le site destinataire depuis son identifiant enregistré. Le nom du site sert de nom au dépôt,
au projet Vercel et au sous-domaine `.vercel.app` ; aucune URL publique à
connaître à l’avance n’est demandée. Le contenu reste un gabarit générique, à
personnaliser ensuite. Les domaines personnalisés se branchent dans Vercel.

Les applications mobiles ne sont pas générées par ce gabarit Next.js.
L’automatisation nécessite les secrets GitHub et Vercel côté serveur de la
plateforme MGS. Aucun jeton de gestion externe ni wildcard `*.vercel.app`
n’est nécessaire pour les liens d’authentification ; voir la documentation
[Créer un projet client automatiquement](https://github.com/philiusdev/plateforme-mindgraphixsolution/blob/master/docs/CREATION-PROJETS-CLIENTS.md).

Un site **déjà branché** et encore monté sur une page accessible au commerçant
connecté est traité au [chapitre 13](#13-migrer-un-site-déjà-branché-vers-larchitecture-admin).

Comptez une vingtaine de minutes.

---

## 0. Ce que le connecteur exige de votre site (à vérifier en premier)

1. Le module `@/lib/mgs-api/session` copié au chapitre 4 (`lireSessionMgs()`).
   Le connecteur l'appelle ; sans lui, les cinq routes d'agence échouent au
   premier appel. Le site ne fournit ni client d'authentification ni table.
2. `MGS_SITE_ADMIN_EMAILS` réglée sur ce site : l'e-mail de la session qui y
   figure (ou un compte administrateur de la plateforme au centre) obtient le
   rôle `admin` et ouvre l'espace d'agence. Sans l'une ni l'autre, l'espace
   n'est jamais monté.

Le détail et le mode d'emploi sont en [2.1](#21-ce-que-le-site-doit-fournir-à-lauthentification).

---

## 1. Ce que le connecteur apporte

| Où | Ce qu'il affiche | Visible par |
|---|---|---|
| Pied de page du site | « Site créé par MindGraphixSolution » (lien vers votre site) | tout le monde |
| Tableau de bord | Bandeau de facturation | l'administrateur du site |
| Onglet « Mon agence » | Coordonnées, annonces, demande d'amélioration, vos offres | l'administrateur du site |

L'espace d'agence n'est pas réservé au « commerçant connecté » mais à un compte
que `lireSessionAdmin()` autorise : e-mail de la session centre présent dans
`MGS_SITE_ADMIN_EMAILS`, ou compte administrateur de la plateforme déclaré par
le centre. C'est lui qui a une formule, des factures et
des demandes. Voir [2.1](#21-ce-que-le-site-doit-fournir-à-lauthentification) et
[5.4](#54-où-monter-le-bouton--et-la-condition-à-ne-pas-contourner).

**Le principe de sécurité :** si la plateforme est down ou si la clé est absente,
le site fonctionne **normalement**. L'onglet « Mon agence » ne s'affiche simplement
pas. Vous ne casserez jamais un site client en installant ce module.

---

## 2. Ce dont vous avez besoin

- Le projet du site client (Next.js, avec un dossier `app/`).
- Node.js 20 ou plus.
- Un accès administrateur à la console MGS, pour provisionner le site et créer
  ou renouveler ses identifiants (« Clients & sites ») : aucun script à lancer
  depuis le dépôt de la plateforme, aucune migration à appliquer à la main pour
  cette intégration.
- L'URL de l'API du centre côté serveur du site (`MGS_API_URL`, repli
  `MGS_API_INTERNAL_URL` puis `NEXT_PUBLIC_MGS_API_URL`, sinon
  `http://localhost:4000` en développement — `lib/mgs-api/config.ts`), qui
  sert à valider la session du visiteur par `GET /v1/me`.

Si le site est en **Expo / React Native** (application mobile), lisez le
[chapitre 7](#7-cas-particulier-application-mobile-expo) : la procédure est différente.

### 2.1 Ce que le site doit fournir à l'authentification

`app/api/agency/_interne/securite.ts` est **le seul fichier du connecteur qui
dépend de votre auth** : il lit la session du centre par `lireSessionMgs()`
(`@/lib/mgs-api/session`, copié avec le connecteur au chapitre 4), qui fait
valider le cookie du visiteur par `GET /v1/me` côté API MGS centrale
(Better Auth), et il accorde le rôle d'administration. Les cinq routes du
dossier (`heartbeat`, `request`, `requests`, `requests/reponse`, `revalidate`)
en dépendent toutes, et aucune autre n'a d'exigence sur votre base de données.

Deux prérequis, à vérifier **avant** de copier quoi que ce soit :

1. **La session du centre** — le module `@/lib/mgs-api/session` (chapitre 4)
   lit le cookie du visiteur et le fait valider par le centre. Le site ne
   fournit ni client d'authentification ni table de profils : si le centre est
   muet ou refuse le cookie, la lecture échoue et les routes répondent `401`.
2. **Le rôle d'administration** — `lireSessionAdmin()` accorde le rôle `admin`
   quand l'e-mail de la session figure dans `MGS_SITE_ADMIN_EMAILS`, ou quand
   le centre déclare le compte administrateur de la plateforme. `401` signifie
   « session illisible ou absente », `403` « je sais qui vous êtes, et ce n'est
   pas un administrateur de ce site ».

Le rôle se règle dans la configuration du site (`MGS_SITE_ADMIN_EMAILS`), pas
dans une base de données chez le commerçant.

> **Point de montage.** Ce que le tableau de bord affiche dépend de la garde de
> rôle de la page où vous montez le connecteur. Le connecteur ne l'impose pas :
> voir [5.4](#54-où-monter-le-bouton--et-la-condition-à-ne-pas-contourner).

---

## 3. Provisionner le client et créer ses identifiants

Dans le tableau de bord administrateur MGS, onglet **Clients & sites**, utilisez
**Provisionner un client et son site**. Choisissez le type du site, indiquez son
URL si elle existe, puis sélectionnez éventuellement un forfait compatible.
Cette action crée un nouvel espace client et un nouvel enregistrement de site ;
elle ne réutilise jamais le premier site d’un client existant.

Le provisionnement affiche **deux lignes, une seule fois** :

```
MGS_SITE_KEY=mgs_xxxxxxxxxxxx
MGS_SITE_SECRET=xxxxxxxxxxxxxxxx
```

> **Copiez-les immédiatement dans les secrets privés du projet client.** Seul
> le hash du secret est stocké sur la plateforme. Le tableau de bord ne peut pas
> réafficher le secret. Pour le remplacer, utilisez **Renouveler les clés** sur
> la ligne du site dans le tableau de bord : la nouvelle clé s’affiche une fois
> et les anciennes sont révoquées dans la même opération.

Le connecteur seul ne peut ni placer ces variables dans votre projet, ni créer
son compte administrateur. Ces opérations restent à effectuer dans le projet
client et son hébergeur.

La console est la seule voie à utiliser ici : elle permet aussi de saisir
catégorie, URL et forfait compatible, et de renouveler les clés sans rattacher
accidentellement une nouvelle installation à un ancien site.

### 3.1 Activer le CMS privé du site

Le CMS se trouve dans **Clients & sites → fiche du site → CMS** au centre de
contrôle MGS. Il n’existe pas de page d’administration publique ni de compte
WordPress : seuls les administrateurs autorisés du centre peuvent modifier,
prévisualiser et publier le contenu.

Lors du provisionnement, vérifiez que le **modèle** et le **forfait du tenant**
correspondent au site. Les modules viennent de l’intersection entre le modèle
et les droits configurés dans le forfait. Un modèle inconnu ou un forfait
absent/inactif bloque les modifications ; les données historiques ambiguës
restent non rattachées jusqu’à leur classification explicite. Aucune donnée
existante n’est supprimée ou publiée implicitement.

Pour le gabarit Next.js `templates/next-generic`, configurez sur le serveur du
site :

```dotenv
MGS_API_URL=https://<api-du-centre>
MGS_SITE_ID=<identifiant-du-site>
MGS_SITE_KEY=<cle-du-site>
MGS_SITE_SECRET=<secret-du-site>
```

Le connecteur lit le contenu publié par `/api/site-content` et protège les
opérations CMS derrière la session administrateur du site. Les routes renvoient
des réponses `private, no-store`; les identifiants sont joints côté serveur et
ne sont jamais acceptés depuis le navigateur. Ne préfixez jamais une de ces
variables d’identification par `NEXT_PUBLIC_`.

Pour Royal Shop, FasoMode et les autres sites déjà intégrés, utilisez
l’adaptateur du projet : il transmet le `MGS_SITE_ID` configuré côté serveur
aux API catalogue, commandes ou réglages déjà utilisées. Ne recopiez pas ces
données dans un second stockage.

Pour vérifier l’intégration du modèle générique depuis la racine du dépôt du
connecteur, lancez `node --test tests/site-starters.test.mjs`. Depuis le
projet client, lancez ensuite ses tests et son build habituels. La réponse
publique de `/api/site-content` ne doit contenir que le snapshot publié et ne
doit jamais contenir une clé ou un secret MGS.

---

## 4. Copier les fichiers

Les chemins du dépôt correspondent **exactement** à leur destination. Copiez :

```bash
# Depuis la racine du dépôt mgs-agency-connector :
cp -r lib/agency/            <projet-client>/lib/agency/
cp -r lib/mgs-api/           <projet-client>/lib/mgs-api/
cp -r components/agency/     <projet-client>/components/agency/
cp    components/agency.css  <projet-client>/components/agency.css
cp    app/api/agency/        <projet-client>/app/api/agency/
cp    app/api/health/        <projet-client>/app/api/health/          # si absent
```

Les échanges de messages sont fournis par `components/agency/agency-messages.tsx`
et `app/api/agency/requests/[id]/messages/route.ts`. Ils exigent une session
d'administration du site, passent par le secret serveur du connecteur et
restreignent la conversation à la demande de ce site.

Si le projet utilise `src/`, prependez `src/` aux chemins de destination.

> ⚠️ `app/api/agency/_interne/securite.ts` lit la session du centre via
> `@/lib/mgs-api/session` (copié ci-dessus). C'est le seul fichier du connecteur
> qui dépend de votre auth, et les cinq routes du dossier en dépendent toutes.
> Vérifiez que le module `mgs-api` est bien copié — voir
> [2.1](#21-ce-que-le-site-doit-fournir-à-lauthentification). Si votre site ne peut
> pas valider la session du centre, c'est ce fichier qu'il faut réécrire, et lui seul.

---

## 5. Brancher l'affichage

### 5.1 La feuille de style

`app/layout.tsx` :

```tsx
import "../components/agency.css";
```

Le layout racine est le bon endroit pour **la feuille de style**, et le mauvais
endroit pour **tout le reste** : voir [5.4](#54-où-monter-le-bouton--et-la-condition-à-ne-pas-contourner).

### 5.2 Le crédit dans le pied de page

`components/site-footer.tsx` : ce fichier est un **Server Component** (il ne doit
pas avoir de `"use client"` en tête).

```tsx
import { AgencyCredit } from "@/components/agency/AgencyCredit";
// …
<AgencyCredit />
```

### 5.3 L'onglet « Mon agence »

Dans une page déjà réservée aux administrateurs, chargez l'espace côté **serveur**,
après avoir vérifié le rôle — le détail est en [5.4](#54-où-monter-le-bouton--et-la-condition-à-ne-pas-contourner).

```tsx
import { lireSessionAdmin } from "@/app/api/agency/_interne/securite";
import { loadAgencySpace } from "@/lib/agency/space";
import { AgencyBillingBanner } from "@/components/agency/AgencyBillingBanner";
import { AgencyPanel } from "@/components/agency/AgencyPanel";
import type { AgencySpace } from "@/lib/agency/types";

export default async function Page() {
  const lecture = await lireSessionAdmin();
  if (!lecture.ok) return <Refus motif={lecture.motif} />;   // composant de refus du site

  const agencySpace: AgencySpace | null = await loadAgencySpace();
  const email = lecture.session.email ?? "";

  return (
    <AdminDashboard
      email={email}
      agencySpace={agencySpace}   // null si la plateforme est injoignable
    />
  );
}
```

Dans `components/admin-dashboard.tsx` :

```tsx
import type { AgencySpace } from "@/lib/agency/types";

export function AdminDashboard({ email, agencySpace }: { email: string; agencySpace: AgencySpace | null }) {
  const tabs = [
    // … vos onglets existants
    ...(agencySpace ? [{ id: "agency" as const, label: "Mon agence" }] : []),
  ];

  return (
    <>
      {agencySpace?.billing && <AgencyBillingBanner billing={agencySpace.billing} agency={agencySpace.agency} />}

      {/* … votre rendu d'onglets */}
      {tab === "agency" && agencySpace && <AgencyPanel space={agencySpace} requesterEmail={email} />}
    </>
  );
}
```

Le `...(agencySpace ? [...] : [])` est important : **il n'y a pas d'onglet vide ni
d'onglet cassé** si la plateforme ne répond pas.

### 5.4 Où monter le bouton — et la condition à ne pas contourner

**Le layout racine est le mauvais point de montage.** Y charger l'espace d'agence
le sérialiserait dans le HTML de toutes les pages publiques — abonnement, factures,
coordonnées du demandeur — lisible dans l'inspecteur sans un clic, et rendrait la
page d'accueil dynamique à cause d'un widget. C'est pour cela que, dans les deux
dépôts de référence (`template-boutique-mgs`, `site-vitrine-mindgraphixsolution`),
les layouts racine ne montent ni bouton flottant, ni panneau, ni onglet : seule la
feuille `components/agency.css` y est importée, et le crédit du pied de page reste
la seule chose de l'agence qui soit publique — il ne lit que `MGS_WEBSITE_URL`.

Le montage réel, dans les deux dépôts de référence :

| Dépôt | Page de montage | Fonction appelée | Condition |
|---|---|---|---|
| `template-boutique-mgs` | `app/admin/page.tsx` | `chargerEspaceAgenceAdmin()` | session centre valide **et** e-mail dans `MGS_SITE_ADMIN_EMAILS`, ou administrateur de la plateforme |
| `site-vitrine-mindgraphixsolution` | `app/espace-client/agence/page.tsx` | `loadAgencySpace()` | idem |

La forme côté template (`app/admin/page.tsx`), après les gardes de session et de rôle :

```tsx
const agencySpace = await chargerEspaceAgenceAdmin();
return agencySpace ? <AgencyFloatingButton space={agencySpace} /> : null;
```

**`chargerEspaceAgenceAdmin()` n'existe pas dans le connecteur** : c'est un fichier
d'intégration du template (`lib/agency-bouton-flottant.ts`), hors de `lib/agency/`
pour ne pas le faire diverger de la copie mot pour mot. Un intégrateur qui
recopie le connecteur dans son propre site n'a donc **rien à copier** : il écrit
lui-même la porte. Le plus simple est d'appeler `lireSessionAdmin()` puis
`loadAgencySpace()` dans la page, comme en 5.3.

**La condition à ne pas contourner :** « un compte connecté au centre » ne suffit pas.
Ce qui autorise, dans `lireSessionAdmin()` (`securite.ts:83-91`), est l'e-mail de la
session présent dans `MGS_SITE_ADMIN_EMAILS` ou le statut d'administrateur de la
plateforme déclaré par `GET /v1/me` ; le rôle accordé vaut alors `admin`
(`ROLES_ADMINISTRATION`). Si la lecture de la session échoue (centre injoignable,
`MGS_API_URL` du site absente en production), `lireSessionAdmin()` renvoie
`401 motif "technique"` : l'espace ne s'affiche pas, et ce n'est pas une panne de
l'agence. Ne remplacez pas cette garde
par un simple `if (user)`, et ne chargez pas l'espace dans un composant client ni
dans une page publique « le temps de voir » — le retrait de l'affichage ne ferme
rien quand la donnée est déjà partie.

Si vous n'avez pas de page `/admin`, créez-en une, ou montez le panneau dans une
page déjà protégée par votre propre garde de rôle. Le connecteur ne monte rien
lui-même : c'est votre page qui décide à qui elle rend l'espace.

> Une page qui charge l'espace est dynamique **par construction** : elle lit les
> cookies. Ne cherchez pas à la rendre statique, et ne replacez pas la garde de
> rôle dans la page pour « gagner » ce rendu dynamique : le contrôle de rôle est
> aussi le contrôle de rendu dynamique.

---

## 6. Les variables d'environnement

Après le provisionnement et la copie des identifiants, ajoutez dans `.env.local` du site client, **puis dans les variables du serveur
de production** (Vercel, Railway, votre hébergeur) :

```env
MGS_PLATFORM_URL=https://plateforme-votre-domaine
MGS_SITE_KEY=mgs_xxxxxxxxxxxx
MGS_SITE_SECRET=xxxxxxxxxxxxxxxx
MGS_TEMPLATE_VERSION=1.1.0
MGS_WEBSITE_URL=https://votre-site-agence
MGS_AGENCY_NAME=MindGraphixSolution
MGS_AGENCY_WHATSAPP=22670123456
MGS_AGENCY_EMAIL=contact@mindgraphixsolution.com
MGS_CACHE_REVALIDATE_S=60
MGS_AGENCY_REQUIRER_SESSION=1
MGS_SITE_ADMIN_EMAILS=admin@votre-site-client
MGS_API_URL=https://plateforme-votre-domaine
MGS_SITE_SLUG=slug-du-site-au-centre-de-controle
```

> ### 🔒 Règle absolue
> **Ne préfixez jamais ces variables par `NEXT_PUBLIC_`.**
>
> `NEXT_PUBLIC_` rend la variable **publique** : son contenu est envoyé à tous les
> visiteurs dans le JavaScript du navigateur. `MGS_SITE_SECRET` deviendrait public et
> n'importe quel visiteur pourrait lire les annonces de votre agence, envoyer des
> demandes en votre nom et siphonner vos leads.
>
> `NEXT_PUBLIC_MGS_API_URL` est la seule variable publique tolérée : une URL
> sans secret, en dernier repli seulement.

`MGS_WEBSITE_URL` est optionnelle, mais elle ne sert pas qu'au crédit du pied de
page : c'est elle qui est comparée à l'origine des appels à
`POST /api/agency/revalidate` et `POST /api/agency/requests/reponse`. Sans elle,
ces deux routes exigent un en-tête `X-MGS-Revalidate` / `Origin` et refusent le
reste — voir le docblock de `app/api/agency/_interne/securite.ts`.

`MGS_CACHE_REVALIDATE_S` est la durée de cache des **lectures** authentifiées
(`/api/v1/agency`, `/api/v1/announcements`, `/api/v1/billing`,
`/api/v1/agency/requests`), en secondes : 60 par défaut, 300 au maximum, `0` pour
ne jamais cacher. Passé ce délai, le rendu suivant relit la plateforme. Ce délai
n'est pas la norme : `POST /api/agency/revalidate` purge le cache immédiatement,
et c'est la voie à utiliser après un changement fait dans l'administration.

`MGS_AGENCY_REQUIRER_SESSION` décide si `POST /api/agency/request` exige une
session connectée. Absente ou `1` : session exigée, et l'email du demandeur est
pris **dans la session**, jamais dans le corps de la requête. Seul `0` (ou
`false`, `non`) rouvre le formulaire anonyme — n'ouvrez cette porte que si le site
a volontairement un formulaire de contact public.

Les variables `MGS_AGENCY_*` sont un filet de sécurité : si la plateforme est
injoignable, ces coordonnées restent affichées. Dès que la plateforme répond,
c'est elle qui fait foi, même pour dire qu'elle n'a pas de numéro.

---

## 6 bis. Blocage en cas d'abonnement non réglé

Les sites créés depuis le template `next-generic` reçoivent d'office
`proxy.ts` (racine) et `lib/etat-site.ts`, copiés par `npm run template:sync`.
Le proxy lit `GET <MGS_API_URL>/v1/public/etat-site?slug=<MGS_SITE_SLUG>`
(cache 60 s ; repli sur `MGS_PLATFORM_URL` si `MGS_API_URL` est absent) et,
seul un `bloque: true` explicite ferme le site.

- **Fail-open total** : slug absent, API muette, réponse illisible ou non-200
  — le site reste ouvert. Une panne de la plateforme ne ferme jamais le site.
- **Exemptions** : `/api/` (les routes de paiement et de preuves de paiement
  du template y vivent, donc le paiement reste possible), `/connexion`,
  `/login`, `/auth`, `/admin`, les pages légales (`cgv`, `confidentialite`,
  `cookies`, `faq`), `robots.txt`, `sitemap.xml`, `favicon.ico`,
  `manifest.webmanifest` et `/_next/`.
- **Aucun texte ne révèle la raison** : la page servie (503) est une
  indisponibilité générique neutre, sans mention d'abonnement ni de
  facturation, avec un lien discret « Connexion » vers `/connexion` pour que
  le client puisse se connecter et régulariser.

### Liste de vérification à la création d'un site

- [ ] `MGS_SITE_KEY` présente et `MGS_SITE_SECRET` présent (jamais préfixés `NEXT_PUBLIC_`) ;
- [ ] `MGS_SITE_ADMIN_EMAILS` renseigne les adresses administratives du site ;
- [ ] `MGS_SITE_SLUG` renseigne le slug du site au centre de contrôle (absent = aucun blocage) ;
- [ ] `MGS_API_URL` renseigne l'origine HTTPS de l'API d'état (repli `MGS_PLATFORM_URL`).

---

## 7. Cas particulier : application mobile (Expo)

**Une application mobile ne peut pas garder le secret.** Tout ce qui est livré dans
un APK ou un IPA est lisible par le client. Le secret du connecteur dans une
application mobile reviendrait à publier la clé de la plateforme.

La solution : faire transiter par la **passerelle du site lui-même**
(`/api/mobile/agency`, fournie par le gabarit `next-generic`), qui garde le secret
côté serveur.

1. L'application Expo obtient le jeton de session du centre par son
   authentification habituelle, et appelle
   `GET <URL du site>/api/mobile/agency` avec `Authorization: Bearer <jeton>`.
2. La passerelle fait valider ce jeton par le centre (session lue via l'URL du
   centre du site, `MGS_API_URL` / `MGS_API_INTERNAL_URL`) et ne laisse passer
   que les e-mails présents dans `MGS_SITE_ADMIN_EMAILS` du site.
3. La passerelle appelle ensuite `/api/v1/agency` côté serveur, avec
   `MGS_PLATFORM_URL`, `MGS_SITE_KEY` et `MGS_SITE_SECRET` du site — jamais
   depuis l'application, jamais dans le code mobile.

Le système B (compte MGS) n'a **pas** ce problème : il passe par la session du
centre, sans secret du site à protéger.

---

## 8. Vérifier que ça marche

Dans le projet du site client, pas dans le dépôt du connecteur :

```bash
npm run lint
npm run build
```

Puis, en local :

```bash
# 1. Le crédit est dans le pied de page
curl -s http://localhost:3000 | grep -o "MindGraphixSolution"

# 2. La plateforme répond
curl -s -o /dev/null -w "%{http_code}\n" \
  -H "X-Site-Key: $MGS_SITE_KEY" \
  -H "Authorization: Bearer $MGS_SITE_SECRET" \
  "$MGS_PLATFORM_URL/api/v1/agency"
# attendu : 200
```

Sur le site démarré, connectez-vous au dashboard avec un compte du centre dont
l'e-mail figure dans `MGS_SITE_ADMIN_EMAILS` (ou un administrateur de la
plateforme) — avec tout autre compte connecté, la page doit refuser
l'accès, et c'est le résultat attendu :

- [ ] l'onglet **« Mon agence »** est visible ;
- [ ] les coordonnées de l'agence s'affichent ;
- [ ] **« Demander une amélioration »** renvoie une confirmation ;
- [ ] les offres de « Nos autres services » ouvrent WhatsApp.

Si aucun onglet n'apparaît, avant d'incriminer la plateforme :

```bash
# 1. Le site répond, et déclare la version de template attendue
curl -s http://localhost:3000/api/health

# 2. Le diagnostic complet de la chaîne, hors ligne
node scripts/verifier-connexion.mjs --site /chemin/vers/le-site-client
```

### Tester la panne de la plateforme

Pour vérifier le comportement de repli, stoppez la plateforme, rechargez le site :
le site doit rester **parfaitement utilisable**, sans onglet « Mon agence » cassé.
C'est le test le plus important.

---

## 9. Ce que voit l'administrateur, et quand

| Situation | Ce qui s'affiche |
|---|---|
| Plateforme injoignable, clé absente | Rien. Le site fonctionne. |
| Aucune facture impayée | Aucun bandeau — c'est le comportement voulu |
| Facture impayée | Bandeau « N facture(s) en attente — montant » + bouton « Voir et payer » |
| Domaine | Jamais affiché : l'espace ne porte aucune donnée de domaine |
| Facturation indisponible (`billing_available: false`) | Aucun bandeau, aucun message d'erreur |
| Section muette (une lecture a échoué) | La liste concernée n'est pas rendue ; `AgencySpace.indisponibles` dit laquelle |

Le bandeau de facturation (`components/agency/AgencyBillingBanner.tsx`) rend
`null` dès qu'il n'y a rien à dire : pas de facture impayée, pas de facturation
disponible, pas de réponse de la plateforme. Il n'affiche ni abonnement — déjà
montré par l'espace — ni date de renouvellement de domaine, que l'espace ne porte
pas. **Ne cherchez donc pas à le faire apparaître pour « vérifier que ça marche »** :
son absence est la preuve qu'il n'y a rien à payer.

---

## 10. Gérer le catalogue depuis la plateforme

Les offres ne sont **jamais écrites en dur** dans le site client. Tout se gère dans
la plateforme :

**Plateforme → onglet « Paramètres agence »** :

- **Coordonnées** : nom, WhatsApp, email, site vitrine → l'onglet « Mon agence » de
  *tous* les sites clients, immédiatement.
- **Offres** : titre, description, message WhatsApp, ordre d'affichage, actif/inactif.
  Une offre ajoutée apparaît partout sans redéploiement.

Les annonces se gèrent dans l'onglet « Annonces » de la plateforme.

---

## 11. En cas de problème

| Symptôme | Cause probable | Solution |
|---|---|---|
| Onglet « Mon agence » absent | Plateforme injoignable, ou variables manquantes | Vérifiez les logs serveur : `[mgs-agency] Plateforme momentanément indisponible.` |
| `403` sur `/api/agency/heartbeat`, `/requests`, `/revalidate` | Session centre valide, mais e-mail hors `MGS_SITE_ADMIN_EMAILS` et compte non administrateur de la plateforme (motif `role`) | Ajoutez l'e-mail dans `MGS_SITE_ADMIN_EMAILS` du site (ou utilisez un compte administrateur de la plateforme) ; un `401 motif "technique"` sur ces routes signifie plutôt une session centre illisible (`MGS_API_URL` du site, centre joignable) |
| Espace affiché sur une page publique | Montage fait sans la garde de rôle | Reprenez [5.4](#54-où-monter-le-bouton--et-la-condition-à-ne-pas-contourner) |
| Le crédit s'affiche sans lien | `MGS_WEBSITE_URL` absente ou invalide | Renseignez-la ; seule `http`/`https` est accepté |
| `403` « Origine non vérifiable » sur `POST /api/agency/revalidate` | `MGS_WEBSITE_URL` absente, ou appel sans en-tête non simple | Renseignez `MGS_WEBSITE_URL`, ou posez `X-MGS-Revalidate` |
| `401` sur `/api/v1/agency` | Clé inconnue ou révoquée côté centre, ou secret qui ne correspond pas au hash stocké | **Renouveler les clés** dans la console MGS (« Clients & sites ») et mettez à jour le `.env.local` ; le secret ne s'affiche qu'une fois |
| `403` sur `/api/v1/agency` | Site désactivé, espace client suspendu ou abonnement inactif (voir le message) | Régularisez dans la console MGS (« Clients & sites ») : réactivez le site ou l'espace, ou soldez l'abonnement |
| `429` | Plus de 60 requêtes/minute | Le cache de 60 s limite les appels ; vérifiez `MGS_CACHE_REVALIDATE_S` et la fréquence de rendu de la page de montage |
| Erreur d'import `@/lib/agency/...` | Le dossier n'a pas été copié au bon endroit | Reprenez le chapitre 4 |
| Le secret apparaît dans le navigateur | Variable préfixée par `NEXT_PUBLIC_` | **Corrigez immédiatement** et faites tourner le secret |
| `Cannot find module '@/lib/mgs-api/session'` | Le module de session du centre n'a pas été copié (chapitre 4) | Reprenez le chapitre 4, puis vérifiez `MGS_API_URL` |

Si un secret a été exposé publiquement, utilisez **Renouveler les clés** dans la
console MGS : l'opération révoque les anciennes clés et en génère de nouvelles.

---

## 12. Les endpoints, en résumé

Le connecteur appelle la plateforme en **serveur → serveur**, jamais depuis le
navigateur.

| Endpoint | Méthode | Sert à |
|---|---|---|
| `/api/v1/agency` | GET | Identité, prestations, offres, abonnement et demandes d'un coup |
| `/api/v1/agency/requests` | GET, POST | Historique des demandes, et création d'une demande d'amélioration |
| `/api/v1/agency/requests/{id}/reponse` | POST | Réponse du commerçant à un devis (`accepte` / `refuse`) |
| `/api/v1/announcements` | GET | Annonces de l'agence |
| `/api/v1/billing` | GET | Factures impayées et moyen de paiement. Hors contrat partagé : `domain` vaut toujours `null` |
| `/api/v1/heartbeat` | POST | Déclare `template_version` — c'est la seule chose que cette route transmet |

Les lectures passent toutes par `callAgency`, qui transforme tout statut non-2xx
en `null` ; la réponse d'un devis passe par `callAgenceAvecDetail`, seule voie qui
conserve le statut HTTP de la plateforme. Aucune écriture n'est mise en cache.

Authentification : en-tête `X-Site-Key` + `Authorization: Bearer <secret>`.
La plateforme compare un hash SHA-256 en temps constant, limite à 60 requêtes
par minute et par site, et refuse tout appel non chiffré en dehors de `localhost`.

---

## 13. Migrer un site déjà branché vers l'architecture admin

Ce chapitre ne concerne que les sites **en production** qui affichent déjà
l'espace d'agence sur une page accessible au commerçant connecté, sans contrôle
de rôle. Le test le plus rapide : `POST /api/agency/heartbeat` appelé avec un
compte sans droit d'administration. La version actuelle de la route répond `403` ;
un `200` signale un déploiement antérieur à la garde de rôle. À vérifier sur le
site concerné — l'état du code déployé n'est pas lisible d'ici.

1. **Vérifiez la session du centre, sans rien casser.** Les routes d'agence lisent
   la session par `GET /v1/me` (`lireSessionMgs()`, URL du centre du site :
   `MGS_API_URL` / `MGS_API_INTERNAL_URL`). Si le centre est injoignable ou
   l'URL absente en production, la lecture échoue en `401 motif "technique"` et
   l'accès est refusé — aucune table à créer chez le commerçant.
2. **Nommez l'administrateur, et lui seul.** Ajoutez son e-mail du centre dans
   `MGS_SITE_ADMIN_EMAILS` du site (un compte administrateur de la plateforme
   est déjà autorisé). Côté connecteur, `ROLES_ADMINISTRATION` vaut
   `["admin"]` : un compte connecté hors liste, et non administrateur de la
   plateforme, reçoit `403 motif "role"` et n'ouvre rien. C'est
   la seule étape qui donne accès — faites-la pour un compte de gestion, pas pour
   un compte client.
3. **Déclarez `MGS_AGENCY_REQUIRER_SESSION=1`.** Absente, `POST
   /api/agency/request` exige déjà une session : le corps ne peut plus fournir
   l'email du demandeur, et c'est le but. Renseignez-la explicitement pour que
   la valeur soit lisible dans les variables du site.
4. **Déplacez le montage, sans fenêtre de maintenance.** Déployez la page de
   montage **avant** de retirer l'ancien point de montage : l'espace est
   simplement absent le temps du déploiement, jamais visible par quelqu'un qui
   n'a pas le droit. Si les deux points coexistent, l'ancien est à supprimer
   immédiatement après.
5. **Vérifiez les deux côtés de la bascule.** Sur les routes `/api/agency/*`, un
   compte sans droit obtient `403 motif "role"` — avant comme après. Sur la page de montage, un
   compte sans droit doit obtenir un refus ou une redirection, **jamais** une page
   qui contiendrait l'espace. Un administrateur qui ne voit rien, lui, signale un
   `401 motif "technique"` : la session du centre est illisible
   (`MGS_API_URL` du site, centre joignable), pas le rôle.
6. **Pointez la purge sur la bonne page.** `POST /api/agency/revalidate` reçoit
   les chemins du **site** à revalider. Un chemin qui n'embarque plus l'espace
   coûte un rendu pour rien.
7. **Notez que les données n'ont pas bougé.** Elles restent au centre, lues par
   `MGS_SITE_KEY` : `MGS_SITE_ADMIN_EMAILS` (et le statut d'administrateur de la
   plateforme) ne décident que de **qui voit**, jamais de ce qui est stocké.
   Aucun export, aucune re-saisie, aucun secret à changer.

Vérification finale, sur le site déployé :

```bash
# La sonde du site : elle ne lit aucun secret et n'appelle pas la plateforme
curl -s https://votre-site-client/api/health
```

Elle répond `{ "status": "ok", "version": …, "timestamp": … }`. La version vient
de `MGS_TEMPLATE_VERSION` : si elle vaut `0.0.0`, la variable est absente et la
plateforme considère le site comme jamais déployé.
