# Diagnostic de la connexion site ↔ plateforme

Ce document sert à une chose : trouver **où** une connexion entre un site client
et la plateforme MindGraphixSolution est cassée, et dire quoi faire ensuite.

Il ne contient pas d'état du projet. Un tel instantané vieillit mal — il décrit
quatre dépôts qui bougent en continu, et il finit par affirmer des choses
fausses à un technicien censé diagnostiquer une panne. Ce qui est écrit ici est
vérifiable dans le code, avec un chemin de fichier et un numéro de ligne, ou
par une commande à exécuter.

L'installation, elle, est décrite dans `INSTALLATION-CONNECTEUR.md`, sections
« Vérifier que ça marche » et « En cas de problème ». Ce document ne s'y
substitue pas : il sert une fois l'intégration en place et le symptôme constaté.

---

## 1. Trois couches, trois outils

Une panne se situe toujours dans l'une de ces trois couches. Les diagnostiquer
dans cet ordre évite de chercher du côté de la plateforme un problème qui
est dans le site.

| Couche | Ce qui s'y joue | L'outil qui la parle |
|---|---|---|
| **1. Le site** | Variables d'environnement, session du centre (`GET /v1/me`), rôle du compte (`MGS_SITE_ADMIN_EMAILS` ou administrateur de la plateforme), origine des appels, quota d'envoi | `scripts/verifier-connexion.mjs` (hors ligne), puis les journaux `[mgs-agency]` |
| **2. La liaison** | URL de la plateforme, garde de sécurité HTTPS/origine, forme de la réponse | `scripts/verifier-connexion.mjs --en-ligne` |
| **3. La plateforme et le centre** | Relais de la plateforme vers le centre, base du centre, quota de 60 requêtes/minute par site | `GET /api/health` **de la plateforme** (vérifications « api mgs » et « base de données ») |

> `app/api/health/route.ts` de ce dépôt n'est pas l'outil de la couche 3. Cette
> route répond `status`, `version` et `timestamp`, n'appelle jamais la plateforme
> et ne dit rien de la connexion : c'est une sonde de disponibilité du site, et
> son en-tête de fichier exclut volontairement cet usage (§3).

---

## 2. Le script, d'abord

Aucune dépendance, uniquement du Node natif. Depuis la racine de ce dépôt :

```bash
# Hors ligne : variables, garde SSRF, dérive de contrat, prérequis plateforme
node scripts/verifier-connexion.mjs

# Idem, sur un site client voisin
node scripts/verifier-connexion.mjs --site ../template-boutique-mgs

# + un vrai GET sur /api/v1/agency, /api/v1/announcements, /api/v1/billing
node scripts/verifier-connexion.mjs --site ../template-boutique-mgs --en-ligne

# + mesure de la marge sous la limite de 60 requêtes/minute (10 appels de plus)
node scripts/verifier-connexion.mjs --site ../template-boutique-mgs --en-ligne --charge

# Tester une URL seule, sans lire de fichier
node scripts/verifier-connexion.mjs --url http://127.0.0.1:3000
```

Options : `--site <chemin>`, `--plateforme <chemin>`, `--url <url>`,
`--en-ligne`, `--charge`, `--timeout-s <n>` (défaut 8), `-a`/`--aide`.

**Code de retour : `0` si aucun problème n'est détecté, `1` sinon.** Le script
termine par un verdict qui récapitule les contrôles passés et les corrections,
dans l'ordre.

### Ce que le script vérifie

| Section | Contrôle |
|---|---|
| `[1]` | Présence de `MGS_PLATFORM_URL`, `MGS_SITE_KEY`, `MGS_SITE_SECRET` et du filet `MGS_AGENCY_*`. Aucune valeur n'est affichée : au mieux la longueur, et 4 caractères du SHA-256 du secret. |
| `[2]` | Rejoue hors réseau le garde de `lib/agency/client.ts:303-310` sur l'URL du site, et signale les cas réels qu'il refuse (§7.1). Vérifie ensuite dans `lib/agency/client.ts` du site si les variables sont lues à chaque appel ou au chargement du module. |
| `[3]` | Dérive de contrat : `space.ts` lit-il `agence.identite`, `types.ts` expose-t-il `prestations`/`offres`/`abonnement`/`demandes`, `contrat-partage.ts` est-il présent. C'est la panne la plus trompeuse : aucune erreur n'est affichée, l'onglet est simplement vide. |
| `[4]` | Côté plateforme voisine : `MGS_API_URL` (URL du centre que le relais `/api/v1/*` utilise) dans son `.env.local`, quand ce fichier est lisible. Absente, le relais retombe sur son défaut (centre de production en production, `localhost:4000` en développement) : signalée en information, jamais en échec. L'état du centre se lit ensuite sur `GET /api/health` de la plateforme (§3), et les identifiants se créent ou se renouvellent dans la console MGS (§6). |
| `[5]` | `--en-ligne` : GET authentifié sur les trois routes, traduction de chaque statut HTTP en cause et en correction, vérification de la forme de la réponse quand le statut est 200. |
| `[6]` | Rappelle les contrôles manuels qui demandent la base du centre : console MGS d'abord, puis trois requêtes psql en lecture seule si un test HTTP ne suffit pas (§6). |

### Ce que le script ne fait jamais

- Il n'écrit rien et ne crée ni ne renouvelle aucun identifiant de site (console MGS, « Clients & sites »).
- Il ne se connecte à aucune base de données.
- Il n'affiche aucun secret, en clair ni tronqué au-delà de l'empreinte.
- Hors `--en-ligne`, il n'effectue aucun appel réseau.

### Deux limites à connaître

- Les variables de production de la plateforme vivent chez son hébergeur : sans
  `.env.local` lisible sur ce poste, la section `[4]` ne peut pas les confirmer.
  Elle le dit en information ; la source de vérité reste la configuration du
  projet plateforme (`MGS_API_URL` comprise) et sa sonde `/api/health` (§3).
- Le script ne teste pas les routes `/api/agency/*` du site. Il valide la
  configuration de `lib/agency/` et la liaison vers la plateforme ; la couche
  « session, rôle, origine » reste à vérifier dans les journaux du site (§5).

---

## 3. La sonde `/api/health` de la plateforme

C'est le troisième outil, mais il n'appartient pas à ce dépôt : c'est
`plateforme-mindgraphixsolution/app/api/health/route.ts`. Elle est publique, sans
authentification, et répond en JSON.

Elle sonde le centre (`GET /health` de l'API centrale, via `MGS_API_URL` de la
plateforme) et rapporte, en vérifications nommées :

1. que l'API du centre répond (« api mgs », bloquante si elle tombe) ;
2. que la base du centre répond (« base de données », champ `base` de la
   réponse du centre : `up`, `down` ou `inconnue`) ;
3. que les boutiques sont joignables en HTTP direct, sur un échantillon borné —
   cette mesure exige la session d'un administrateur : sans session, elle
   reste `null` en information, ce qui est l'état normal d'un moniteur externe ;
4. que la facturation est configurée, quand la session permet de le lire.

Si le centre ou sa base ne répond pas, les mesures restent `null`, la cause
bloquante est déjà dite par les deux premières vérifications, et la sonde
renvoie `503` avec `status: "hs"`.

Elle renvoie `status` (`ok`, `degrade`, `hs`), un résumé, la durée du contrôle,
le détail de chaque vérification, et des mesures (nombre total de sites,
inactifs…). Le code HTTP `503` n'est renvoyé que pour `hs` — un `degrade` se
lit dans le corps.

**Ce que cette sonde ne couvre pas :** elle décrit l'état de la plateforme, pas
celui d'un site client donné. Elle ne dit rien de la clé, du secret, de
l'URL déclarée par un site, ni de sa configuration. Un `ok` n'exclut pas qu'un
site particulier soit mal configuré.

---

## 4. Symptômes et causes

| Symptôme | Cause probable | Où le vérifier | Correction |
|---|---|---|---|
| L'onglet « Mon agence » est absent, aucune erreur visible | Une des trois variables critiques manque, ou le filet de repli n'est pas configuré | `node scripts/verifier-connexion.mjs` | Renseigner les variables dans `.env.local`, puis redémarrer le serveur de développement |
| L'onglet est présent mais vide, sans message d'erreur | Une dérive de contrat (`space.ts` lit un contrat plat au lieu de `agence.identite`) | Script, section `[3]` | Recopier `lib/agency/` depuis ce dépôt vers le site client |
| Le nom de l'agence s'affiche mais pas le WhatsApp | La plateforme n'a pas de numéro renseigné pour cette identité | Script, section `[3]`, qui signale l'absence | Renseigner le WhatsApp dans l'administration de la plateforme |
| Un changement fait dans l'administration n'apparaît pas sur le site | Le cache des lectures n'a pas encore expiré | Attendre `MGS_CACHE_REVALIDATE_S` (60 s par défaut) ou appeler `POST /api/agency/revalidate` | Purger explicitement (§7.2) ; ce n'est pas une panne |
| `401 Non autorisé` sur `/api/v1/agency` | Clé inconnue ou révoquée côté centre, ou secret qui ne correspond pas au hash stocké | Script `--en-ligne`, ou psql (§6) : `site_credentials.revoked_at IS NULL` | **Renouveler les clés** dans la console MGS (« Clients & sites ») ; le secret n'est affiché qu'une fois |
| `403` sur `/api/v1/agency` | Site désactivé, espace client suspendu ou abonnement inactif (le message renvoyé le dit) | Corps de la réponse ; console MGS, ligne du site | Réactivez le site ou l'espace, ou soldez l'abonnement, dans la console |
| `400 Connexion sécurisée requise` | L'URL de la plateforme est en HTTP hors `localhost` | Script, section `[2]` | Passer en `https://` |
| `429 Limite de requêtes atteinte` | 60 requêtes/minute par site, appliquées en base | Script `--en-ligne --charge` | Augmenter `MGS_CACHE_REVALIDATE_S` (300 s max) ; le panneau fait 3 GET par rendu |
| `500` sur toutes les routes `/api/v1/*` | Erreur du centre, relayée telle quelle par la plateforme | Journaux de la plateforme et du centre ; `GET /api/health` de la plateforme (§3) | Suivre la vérification en échec de la sonde (§3) ; ce n'est pas une variable du site |
| `503` sur `/api/v1/agency` ou `/api/v1/billing` | Centre injoignable pour le relais de la plateforme, ou base du centre qui ne répond pas | `GET /api/health` de la plateforme : vérifications « api mgs » et « base de données » (§3) | Rétablir le centre (ou sa base) ; le site, lui, dégrade en silence (§7.3) |
| Le crédit « Site créé par MindGraphixSolution » s'affiche mais sans lien | `MGS_WEBSITE_URL` absente ou invalide | Script, section `[1]` | Renseigner `MGS_WEBSITE_URL` en toutes lettres, en `http` ou `https` uniquement |
| Le formulaire de demande renvoie `401 Connectez-vous pour envoyer une demande` | `MGS_AGENCY_REQUIRER_SESSION` vaut `1` ou est absente (c'est le défaut) | `app/api/agency/request/route.ts:258` | C'est le comportement voulu. Seul `0` rouvre le formulaire anonyme |
| Le bouton flottant n'apparaît pas | Le contrat de la plateforme décide de sa visibilité : numéro absent, ou bouton désactivé dans l'administration | `space.identite.bouton_flottant` ; administration de la plateforme | Activer le bouton et renseigner un WhatsApp côté plateforme |
| Aucun bandeau de facturation ne s'affiche | C'est le comportement normal : le bandeau ne rend rien tant que `billing_available` n'est pas `true` et qu'il n'y a aucune facture impayée | `components/agency/AgencyBillingBanner.tsx` | Rien à corriger. Le domaine n'est pas traité : `/api/v1/billing` renvoie toujours `domain: null` |

---

## 5. Ce que le script ne voit pas : la couche « site »

Les cinq routes du connecteur (`heartbeat`, `request`, `requests`,
`requests/reponse`, `revalidate`) passent toutes par
`app/api/agency/_interne/securite.ts`. C'est le seul fichier du connecteur qui
dépend de l'authentification du site : il appelle `lireSessionMgs()`
(`@/lib/mgs-api/session`, copié avec le connecteur), qui fait valider le cookie
du visiteur par `GET /v1/me` côté centre, puis accorde le rôle `admin`
(`ROLES_ADMINISTRATION = ["admin"]`, `securite.ts:19`) si l'e-mail de la
session figure dans `MGS_SITE_ADMIN_EMAILS` ou si le centre déclare le compte
administrateur de la plateforme (`securite.ts:83-89`). Aucun contrôle de ce
type n'est vérifié par le script (qui signale seulement la présence des
variables en section `[1]`) ni par la sonde `/api/health` de la plateforme.

| Journal ou statut sur le site | Cause | Correction |
|---|---|---|
| `[mgs-agency] Lecture de session impossible.` puis `401 Authentification indisponible. Réessayez dans un instant.` (motif `technique`) | `lireSessionMgs()` a levé : centre injoignable ou réponse illisible (`securite.ts:61-64`, `lib/mgs-api/session.ts:18-31`) | Vérifier l'URL du centre du site (`MGS_API_URL` / `MGS_API_INTERNAL_URL`, repli `NEXT_PUBLIC_MGS_API_URL` puis `localhost:4000` — `lib/mgs-api/config.ts`) et que le centre répond |
| `403 Accès réservé à l'administration.` (motif `role`) | Session centre valide, mais e-mail hors `MGS_SITE_ADMIN_EMAILS` et compte non administrateur de la plateforme (`securite.ts:91`) | Ajouter l'e-mail dans `MGS_SITE_ADMIN_EMAILS` du site, ou se connecter avec un compte administrateur de la plateforme |
| `403 Origine non autorisée.` ou `403 Origine non vérifiable.` | `POST /api/agency/revalidate` et `POST /api/agency/requests/reponse` comparent l'origine de l'appel à `MGS_WEBSITE_URL` ; sans elle, ou sans en-tête `Origin`, elles exigent un en-tête `X-MGS-Revalidate` (`securite.ts:370-388`) | Renseigner `MGS_WEBSITE_URL`, ou appeler ces routes avec `X-MGS-Revalidate: 1` |
| `[mgs-agency] Adresse de requête non autorisée.` | `MGS_PLATFORM_URL` ne passe pas le garde d'origine (`client.ts:308`) | Corriger l'URL (§7.1) |
| `401 Connexion requise.` (motif `non_connecte`) | `GET /v1/me` ne renvoie aucun utilisateur (cookie absent ou refusé par le centre), sur une route qui exige une session | Se connecter au centre ; `heartbeat`, `requests`, `requests/reponse` et `revalidate` exigent ensuite un administrateur du site (`MGS_SITE_ADMIN_EMAILS` ou administrateur de la plateforme) |

Sauf l'URL refusée, qui retombe dans le silence du §7.3, ces refus sont des
`401`/`403` explicites. C'est la différence entre une panne de configuration,
visible immédiatement, et une panne de service, qui se dégrade en silence.

---

## 6. Les vérifications qui demandent un accès à la base du centre

Le script ne se connecte à aucune base de données. D'abord, la console MGS
(« Clients & sites ») : existence du site, son état, et création ou
renouvellement de ses clés (le secret ne s'affiche qu'une fois ; un
renouvellement révoque les anciennes clés). Si un test HTTP reste insuffisant,
l'exploitant du centre peut jouer ces trois requêtes en lecture seule, en
`psql` sur la base du centre (URL PostgreSQL du serveur central). Elles ne
modifient rien.

```sql
-- 1. La clé existe-t-elle, et n'est-elle pas révoquée ?
select key_id, revoked_at, created_at
  from site_credentials
 where key_id = '<votre MGS_SITE_KEY>';

-- 2. Quel site porte cette clé, et en quel état est-il ?
select s.id, s.nom, s.slug, s.statut, s.archived_at, s.tenant_id, s.probed_at
  from sites s
  join site_credentials c on c.site_id = s.id
 where c.key_id = '<votre MGS_SITE_KEY>';
-- statut <> 'actif' ou archived_at renseigne  =>  403 « Site désactivé »

-- 3. Quelles requêtes ce site a-t-il faites récemment ?
select endpoint, status, created_at
  from api_request_log
 where site_id = (select site_id from site_credentials
                   where key_id = '<votre MGS_SITE_KEY>')
 order by created_at desc
 limit 20;
```

Lecture :

- `0 ligne` au point 1 → la clé n'a jamais été créée pour ce site → provisionnez ou renouvelez-la dans la console MGS.
- `revoked_at` non `NULL` → la clé a été révoquée (un renouvellement révoque les anciennes clés) → renouvelez dans la console et mettez à jour le `.env.local` du site.
- Point 2 sans ligne → la clé du point 1 ne porte aucun site : incohérence à traiter dans la console, pas côté site.
- Point 2 avec `statut <> 'actif'` ou `archived_at` renseigné → le centre répond `403` « Site désactivé » → réactivez le site dans la console.
- Point 3 chargé sur une minute → le `429` est un débit réel du site, pas une panne (§7.4).
- Pour l'état de la base du centre, pas de requête à inventer : la sonde de la plateforme suffit (`GET /api/health`, vérification « base de données », §3).

---

## 7. Les pièges vérifiés dans le code

### 7.1 `localhost` ≠ `127.0.0.1`

`lib/agency/client.ts:303-310` refuse toute URL dont le protocole n'est pas
`https:` et dont le nom d'hôte n'est pas exactement la chaîne `"localhost"` (le
même contrôle existe côté plateforme, sur l'URL qu'il reçoit :
`lib/site-auth.ts:7-9`) :

```ts
if (
  requestUrl.origin !== baseUrl.origin
  || !requestUrl.pathname.startsWith("/api/v1/")
  || (baseUrl.protocol !== "https:" && baseUrl.hostname !== "localhost")
) {
  return { pret: false };
}
```

`new URL("http://127.0.0.1:3000").hostname` vaut `"127.0.0.1"`, qui n'est jamais
égale à `"localhost"`. Un site qui écrit `MGS_PLATFORM_URL=http://127.0.0.1:3000`
en développement obtient un refus silencieux de toutes ses lectures.

Les slashs finaux sont inoffensifs : `client.ts:291` fait
`.replace(/\/+$/, "")`. Un chemin dans l'URL est ignoré, pas refusé — le client
reconstruit l'URL depuis `baseUrl.origin`.

### 7.2 Le cache des lectures

Les quatre lectures authentifiées (`/api/v1/agency`, `/api/v1/agency/requests`,
`/api/v1/announcements`, `/api/v1/billing`) sont mises en cache côté serveur
pendant `MGS_CACHE_REVALIDATE_S` secondes : 60 s par défaut, 300 s au maximum, 0
pour ne jamais cacher (`client.ts:366-372`). L'étiquette `mgs-agence` porte ces
lectures.

Un changement fait dans l'administration de la plateforme apparaît donc au pire
après ce délai. Pour le rendre immédiat, la route `POST /api/agency/revalidate`
purge l'étiquette et les chemins demandés (`purgerCacheAgence`,
`lib/agency/space.ts:735-748`). Elle ne fait aucun appel à la plateforme et ne
coûte rien au quota du site. Elle est réservée à l'administrateur du site et
protégée par le contrôle d'origine (§5).

Ce délai est un filet de sécurité, pas la norme : c'est `revalidate` qui est le
chemin normal après un changement côté plateforme.

### 7.3 Le silence est une dégradation, pas une panne

`callAgency` ne lève jamais. Il renvoie `null` si la plateforme est injoignable,
muette, en erreur, ou si une variable manque (`client.ts:153` et `client.ts:294`).
Le site continue de fonctionner ; l'onglet « Mon agence » ne s'affiche pas.

La conséquence pratique : l'absence d'un onglet ne prouve pas que la plateforme
est en panne. Elle peut signifier que le site n'a jamais été configuré. La
distinction se fait en comparant la sortie du script (hors ligne) et le test
`--en-ligne`.

### 7.4 Trois limites de débit, à ne pas confondre

- **60 requêtes/minute par site et par endpoint** : comptées au centre sur son
  journal `api_request_log` (fenêtre glissante d'une minute). Un `429` ici vient
  du centre, à travers le relais de la plateforme.
- **5 appels par fenêtre de 60 s par session** : limiteur en mémoire du site
  (`app/api/agency/_interne/limite.ts:38-41`), appliqué uniquement à
  `POST /api/agency/request`. Un `429` ici vient du site, avec un en-tête
  `Retry-After`.
- **1 lecture par chemin, en fenêtre de 20 s** : après un `5xx` ou un `429`, le
  chemin correspondant est court-circuité pendant 20 s (`client.ts:62, 353-355`).
  Les autres chemins continuent. Un `503` sur `/api/v1/billing` ne dit donc pas
  que `/api/v1/agency` est en panne — c'est même la raison pour laquelle la
  mémoire d'échec est par chemin et non globale.

---

## 8. Par où commencer, dans l'ordre

1. **Hors ligne, sur le site client** :
   `node scripts/verifier-connexion.mjs --site ../<votre-site>`.
   Corriger ce qu'il signale avant toute autre chose.
2. **En ligne**, si le hors ligne est propre :
   `--en-ligne`. Un `200` avec `agence.identite` présent confirme la liaison.
3. **Si le hors ligne et le en ligne sont propres, mais que l'onglet est
   toujours absent ou vide** : lire la section 5 (rôle, session, origine) et les
   journaux `[mgs-agency]` du site. Le problème est côté site, pas côté
   plateforme.
4. **En cas de `5xx` ou de `503`** : lire `/api/health` de la plateforme
   (section 3) et la section 4.
5. **En cas de doute sur la base du centre** : passer d'abord par la console MGS
   (« Clients & sites »), puis par les trois requêtes psql en lecture seule de
   la section 6, jouées par l'exploitant du centre.
