# Rémi Bélanger — V79 autonome

La vitrine reprend la V79 validée, avec le logo RB animé, le fond architectural, l’avatar et la visite de l’exemple de toiture. Son formulaire est relié au tableau de bord autonome.

La vue d’ensemble de `/gestion` réunit les demandes récentes, la prochaine visite et les accès aux factures, aux soumissions et aux chantiers. Sur cellulaire, la barre inférieure donne accès aux demandes, à l’agenda et aux factures. Le menu ouvre les autres outils.

Next.js / React / Drizzle / SQLite (local) ou Turso Free (distant). Le site FR `/` et EN `/en` reste public ; la gestion et ses fichiers sont réservés à Rémi via Google OAuth. Aucun abonnement de messagerie SMS, agrégateur bancaire ou générateur d’images n’est nécessaire. Les anciennes tables d’historique sont conservées par les migrations additives.

## Démarrer sur un ordinateur existant

Node.js 22.13+ et npm :

```sh
npm ci
cp .env.example .env.local
# Renseigner Google OAuth, NEXTAUTH_URL et les secrets locaux.
npm run setup
npm run build
npm start
```

`setup` applique les migrations puis les exemples idempotents : clients/chantiers EXEMPLE, tâches, 14 matériaux à stock/prix zéro, fournisseurs à compléter et modèles de soumissions FR/EN liés à info.remibelanger@gmail.com. Les données existantes ne sont jamais écrasées. Aucun message ne part pendant l’initialisation.

Un lancement Docker local est aussi fourni : `docker compose up --build -d` après configuration de `.env.local`. Le volume nommé conserve la base. Cette solution n’exige pas d’abonnement logiciel supplémentaire ; elle utilise votre ordinateur, votre connexion et votre forfait existants. Pour y accéder depuis le cellulaire, configurer un accès réseau HTTPS et l’URL publique de connexion Google.

## Déploiement Vercel + Turso

Le projet est techniquement prêt pour les fonctions Vercel et Turso : `vercel.json`, `vercel-build` (migrations + seed + build), cron quotidien et absence d’écriture locale pour les pièces jointes. Aucune base SQLite persistante sur le disque éphémère de Vercel n’est supposée.

**Limite contractuelle importante : Vercel Hobby est réservé à l’usage personnel non commercial.** Cette application sert l’activité de Rémi ; on ne peut donc pas garantir un hébergement commercial gratuit sur Hobby. La configuration fournie convient aux essais personnels autorisés par Vercel. Pour l’exploitation commerciale à coût d’abonnement nul, conserver le lancement sur une machine existante ou choisir un hébergeur dont l’offre gratuite autorise explicitement cet usage. Aucun plan payant ni déploiement externe n’a été activé par cette archive.

Sources officielles : [Vercel Hobby](https://vercel.com/docs/plans/hobby), [conditions d’utilisation](https://vercel.com/legal/terms), [Turso Free](https://turso.tech/pricing). Les offres gratuites ont des quotas et peuvent évoluer : ne pas activer d’option de dépassement facturé. Le code n’achète ni ne souscrit aucun service.

Pour un essai Vercel :

1. Créer une base **Turso Free**, obtenir son URL `libsql://…` et son jeton d’accès, sans passer à une offre payante.
2. Importer le dépôt dans Vercel. Reporter les variables `.env.example` dans les variables serveur du projet, en particulier `DATABASE_URL` distant, `DATABASE_AUTH_TOKEN`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` HTTPS et les identifiants OAuth Google. Ne jamais utiliser `NEXT_PUBLIC_` pour ces secrets.
3. Régler le callback Google sur `https://votre-projet.vercel.app/api/auth/callback/google`.
4. Déployer. `npm run vercel-build` initialise la base de façon idempotente. Utiliser une base distincte pour les previews afin de ne pas tester sur les dossiers de production.
5. Ajouter `CRON_SECRET` pour la tâche photo quotidienne à 13:00 UTC ; elle crée les alertes dans l’app. En cas d’absence de cron, l’ouverture du tableau de bord actualise aussi ces demandes.

Les photos privées sont compressées sur le téléphone, limitées à **1 Mo** chacune et conservées dans la base (`media_contents`), jamais dans `/public` ni dans le système de fichiers éphémère. La requête multipart reste sous 1,5 Mo. Plafond logiciel par défaut : 100 Mo de photos brutes (base64 occupe environ un tiers de plus). À ce plafond, le site arrête les ajouts ; il ne passe pas à un stockage payant. Télécharger les photos à conserver puis utiliser Supprimer dans la galerie pour libérer l’espace. Surveiller aussi les quotas globaux de Turso et de l’hébergeur.

## Demandes envoyées depuis la vitrine

Les formulaires français et anglais utilisent le même traitement. Une soumission valide enregistre en une seule opération le dossier dans **Réception**, un brouillon de réponse au client et un **Avis de demande du site** destiné à `info.remibelanger@gmail.com`. Une relance du même envoi garde la référence initiale.

L’avis apparaît immédiatement dans **Courriels** et **À valider**. Pour l’ouvrir dans Gmail, valide-le puis sélectionne la création de brouillon après avoir connecté la boîte info. Le formulaire fonctionne avec la base du site même si Gmail est déconnecté. La confirmation client s’affiche à l’écran.

La vitrine présente les quatre métiers et s’en tient à la zone Montréal et environs. L’exemple toiture décrit une méthode de travail. Le guide vocal utilise des pistes synthétiques FR/EN incluses dans l’archive.

## Connexion Google et courriels gratuits

Créer un client Google Cloud **Application Web**, activer Gmail API et configurer le consentement pour `openid email profile gmail.readonly gmail.compose`. En mode Test, ajouter Rémi comme utilisateur autorisé. Les jetons hors ligne des applications de test peuvent expirer après sept jours : reconnecter ou terminer la configuration de production selon les règles Google.

Variables : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET` (32 caractères minimum, `openssl rand -base64 48`). Le compte Google vérifié doit correspondre exactement à `REMI_EMAIL`, par défaut `info.remibelanger@gmail.com`, et à `GMAIL_MAILBOX`. Aucun en-tête d’identité de plateforme n’est accepté.

Les jetons Gmail sont chiffrés AES-256-GCM côté serveur avec `TOKEN_ENCRYPTION_KEY` ou `NEXTAUTH_SECRET`. Garder la clé stable, sinon reconnecter Google. Gmail API utilise ses quotas gratuits ; aucun service mail tiers payant n’est branché.

Dans Courriels, actualiser la boîte réelle, lire le texte et préparer une réponse. Enregistrer, soumettre à validation puis approuver le document avant de créer son brouillon dans la boîte info. Rémi relit et envoie depuis sa messagerie. Il n’existe pas d’action d’envoi automatique au client.

### Secours SMTP / IMAP standard

Facultatif : `MAIL_USER` (la même boîte info), `MAIL_PASSWORD` (mot de passe d’application, jamais le mot de passe principal si le fournisseur propose des mots de passe d’application), `IMAP_HOST`, `IMAP_PORT=993`, `IMAP_DRAFTS_FOLDER` si la découverte du dossier échoue, `SMTP_HOST`, `SMTP_PORT=465` ou `587`. TLS est obligatoire ; les certificats ne sont jamais désactivés.

- `MAIL_MODE=gmail` : Gmail API d’abord, lecture IMAP en secours si configurée. Création d’un brouillon par IMAP uniquement en cas d’échec d’autorisation certain, jamais après un délai réseau incertain qui pourrait avoir déjà créé le brouillon.
- `MAIL_MODE=imap` : lecture de la boîte et des brouillons par IMAP ; les brouillons approuvés sont ajoutés au dossier Drafts. Les messages trop volumineux restent à ouvrir dans la messagerie.
- SMTP sert aux alertes photo à Rémi seulement, si `ENABLE_PHOTO_EMAIL=true`. Les réponses client restent des brouillons. Pour Gmail standard, activer l’authentification à deux facteurs et créer un mot de passe d’application si le compte l’autorise ; sinon conserver Gmail API.

## SMS natifs, sans fournisseur

Les boutons **Prêt / Confirmer le RDV** et **Je suis en chemin** sont disponibles dans les fiches, l’agenda et les cartes de chantier. Ajouter le téléphone du client, la date, l’heure et l’adresse. Le lien `sms:` ouvre Messages avec le destinataire et le texte : séparateur `&body=` pour iPhone/iPad, `?body=` pour Android. Les accents, apostrophes et adresses sont encodés ; un numéro ne peut pas injecter de commande.

Le message En chemin reprend le prénom et le texte demandé avec **~20 min**, modifiable dans Messages. Ce délai n’est pas calculé par GPS. Le SMS de confirmation contient la date, l’heure, l’adresse et le lien GPS. Les soumissions approuvées proposent aussi un SMS « soumission prête ».

**Rémi appuie lui-même sur Envoyer.** Le site n’envoie, ne facture et ne certifie la livraison d’aucun SMS. L’utilisation est sans frais supplémentaires si les SMS concernés sont inclus dans son forfait ; les tarifs de l’opérateur, du roaming ou des destinations internationales restent ceux de son forfait. Sur ordinateur ou selon l’app Messages installée, le système peut ne pas prendre en charge le lien ; le texte reste copiable. Faire un essai réel iPhone/Android avant usage courant.

## Agenda intelligent : demandes, soumissions et chantiers

Le moteur commun de `app/planning.ts` et `/api/gestion/planning` regroupe les visites :

- Code postal canadien : rapprochement par les trois premiers caractères (RTA/FSA).
- Sinon : quartier/secteur saisi explicitement, normalisé sans accents ni ponctuation.
- Aucun appel Nominatim ou autre géocodeur ; aucune adresse envoyée à un service tiers pour cette analyse.
- Priorité aux jours où une visite ou un chantier du même secteur existe déjà ; recherche de créneaux de 8 h à 17 h, sans chevauchement, avec marge de 20 minutes. Les créneaux déjà passés du jour sont exclus (heure America/Toronto).
- Le badge **Même secteur — Zéro détour** signale cette approximation. Il ne garantit ni une distance nulle ni un temps de trajet : une RTA peut être étendue. Toujours vérifier le GPS avant de confirmer.

Dans Réception, les suggestions proviennent du secteur transmis par la demande et des rendez-vous/chantiers déjà enregistrés. Choisir un créneau puis enregistrer le suivi. Dans Soumissions, reprendre une demande reçue : choisir un créneau enregistre aussi la visite dans l’agenda de cette demande et reprend la date dans la fiche de soumission. Une soumission saisie sans demande source garde une date proposée dans sa fiche ; il faut créer le rendez-vous dans Réception ou Chantiers pour le réserver. Dans Chantiers, renseigner le secteur, l’heure, la durée et la date de début, puis enregistrer. Les liens GPS Google Maps et Apple Plans ouvrent une application externe sans clé payante. ICS reste un export manuel, sans synchronisation calendrier.

## Banque gratuite : relevés CSV / OFX et saisie mobile

Aucune clé bancaire ni connexion à un agrégateur n’est nécessaire. Télécharger un relevé CSV ou OFX depuis l’espace bancaire (selon les formats disponibles de votre banque), puis l’importer dans Finances → Banque. Exemples CSV et OFX inclus. Si le format CSV exporté par la banque diffère, adapter les colonnes au modèle ; le code ne prétend pas couvrir toutes les variantes propriétaires de chaque établissement.

- Taille maximale : 2 Mo et 2000 opérations.
- CSV : `date` en AAAA-MM-JJ, `description`/`libellé`, `amount`/`montant` signé ou `débit`/`crédit`, `id`/`référence` facultatif. Virgule ou point-virgule ; deux décimales maximum. Les débits sont négatifs.
- OFX SGML (1.x) et XML (2.x) : `STMTTRN`, `DTPOSTED`, `TRNAMT`, `FITID`, `NAME`/`MEMO`. Entités/DTD externes refusées. Les identifiants FITID sont conservés.
- Donner à chaque compte un nom stable, par exemple `desjardins-affaires`. Les identifiants stables évitent les doublons au sein d’un compte, y compris entre CSV et OFX lorsqu’ils sont identiques. Sans identifiants, la déduplication date/libellé/montant/occurrence est fiable pour le réimport d’un relevé identique, mais ne garantit pas tous les recouvrements de relevés : vérifier les doublons.
- **Ajouter** dans Banque permet une saisie mobile directe (montant signé). Le rapprochement reste manuel. La trésorerie additionne solde d’ouverture et relevés importés ; les factures/dépenses ouvertes forment une projection distincte.

## Marketing, prospection et suivi quotidien

- **Réseaux Sociaux** est prérempli sur six semaines. Ouvrir un brouillon, sélectionner le chantier si nécessaire, vérifier le visuel, le texte, le canal et l’heure de Montréal, puis valider le créneau. Le mardi à 18 h 30 est un point de départ modifiable selon les retours du public.
- **Prospection & Partenaires** propose trois répertoires et le vivier de voisinage. Renseigner un contact vérifié, sa source et l’autorisation de prise de contact. Préparer un brouillon dans la boîte info ou dans Messages. Consigner l’envoi après l’avoir effectué. Les relances deviennent disponibles à J+3 et J+7 après le premier envoi. Fermer le suivi si le contact le demande.
- **Campagnes 0 $** prépare une annonce par service et secteur, avec une variante par semaine et un PNG. Copier et publier sur le canal, puis consigner la publication. Les annonces de services sur Kijiji et Facebook se publient à la main selon les catégories autorisées. Utiliser une Page ou un groupe local qui accepte ces annonces lorsque Marketplace ne les accepte pas.
- **Pilotage** regroupe les demandes selon sept étapes. Relier une demande à son chantier après l’accord. La fin du chantier ou l’émission de la facture fait progresser l’affichage. Les quatre périodes de la feuille de route se cochent à mesure.

### Déclencher les automatismes avec un planificateur gratuit

Exécuter `npm run setup` sur la base cible. Ce script applique la migration et insère les modèles sans écraser les dossiers. Donner une valeur secrète aléatoire à `CRON_SECRET` dans `.env.local`.

Sur une machine existante qui reste allumée, faire exécuter le script par le planificateur du système. Exemple pour une vérification toutes les 15 minutes :

```cron
*/15 * * * * cd /chemin/vers/remi-belanger-gratuit && /usr/bin/npm run growth:cron
```

Adapter les chemins. Le script lit `NEXTAUTH_URL` et `CRON_SECRET` et appelle `POST /api/cron/growth`. Un orchestrateur existant peut aussi envoyer la requête avec `Authorization: Bearer <CRON_SECRET>`. Le cron quotidien fourni pour les essais personnels sur Vercel ne suit pas aussi précisément les créneaux. Les conditions d’hébergement commercial figurent ci-dessus.

Les demandes de photo apparaissent pour un vrai chantier actif, avec une consigne par publication. L’envoi d’un courriel à Rémi est facultatif et utilise le serveur SMTP configuré. À partir de 24 h sans visuel, le prochain passage crée une carte RB en PNG. Le texte de l’avant/après devient un conseil général lorsque les photos manquent. Une comparaison réelle demande les deux photos du chantier, avec l’autorisation de publication. Les visuels générés et les photos restent à valider. L’ouverture du tableau de bord met aussi à jour les alertes et les cartes. La diffusion des publications utilise le planificateur authentifié.

### Connecter des canaux de publication

| Canal | Configuration facultative |
|---|---|
| Page Facebook | Renseigner `META_GRAPH_VERSION`, `META_PAGE_ID` et `META_PAGE_ACCESS_TOKEN`. Le jeton de Page doit être autorisé à publier (`pages_manage_posts`). Le moteur publie un message ou une photo. |
| Google Business Profile | Renseigner les identifiants de fiche, avec un accès à l’API approuvé par Google et un jeton dans la portée `business.manage`. Le jeton de renouvellement utilise le client OAuth configuré. La publication directe Google est textuelle. |
| Instagram ou autre flux | Fournir un webhook HTTPS et un secret, par exemple avec n8n auto-hébergé. Le webhook prend en charge les canaux configurés. Il reçoit `postId`, `channel`, `title`, `caption`, `scheduledAt` et éventuellement `image:{mime,base64}`. Vérifier le jeton Bearer et dédupliquer `Idempotency-Key`. Renvoyer `{"published":true,"id":"identifiant"}` seulement après confirmation du canal. |

Les canaux sans connexion restent utilisables en mode manuel, par copie du texte et téléchargement du visuel. Si le résultat n’est pas confirmé pendant une tentative, vérifier le canal avant de consigner la publication ou de revenir au brouillon.

### Fin de chantier et marge

Un chantier terminé ou facturé prépare les actions de suivi et un brouillon Google. Renseigner `GOOGLE_REVIEW_URL` pour préparer le SMS d’avis. Le code de parrainage ouvre un SMS proposant 50 $ de remise sur de prochains petits travaux d’entretien, après réalisation du chantier référé. Rémi relit et appuie sur **Envoyer** dans Messages, puis consigne l’envoi. Les SMS utilisent son forfait mobile.

**Chantiers** affiche les factures émises ou payées avant taxes, déduction faite des dépenses affectées et du coût des heures validées. Renseigner les coûts nets après taxes récupérables. Pour les dossiers qui ne contiennent pas cette information ou de taux figé, le calcul reprend le total de la dépense ou le taux horaire disponible. Affecter les frais indirects au chantier pour les inclure. Le relevé bancaire sert au rapprochement et le bon d’achat sert au stock.

## ERP et reprise des données

Clients, tâches, historique, employés/heures, fournisseurs, matériaux, bons d’achats, dépenses/reçus, factures et impressions sont conservés. Réception de stock transactionnelle et unique ; les achats restent manuels. Les écritures utilisent les révisions pour éviter d’écraser une autre modification. Configurer identité d’entreprise, taxes et modalités de règlement avant émission de factures.

Pour une installation de la version précédente contenant des photos sur disque : sauvegarder base et fichiers, appliquer `npm run db:migrate`, puis `npm run media:migrate` depuis la machine qui possède les fichiers (répertoire `LEGACY_UPLOAD_DIR` ou `./data/uploads`). Les anciennes images de plus de 1 Mo doivent être compressées avant cette migration ; l’outil s’arrête sans effacer les originaux. Pour les anciennes opérations bancaires importées, vérifier la nouvelle convention de noms de comptes avant tout réimport afin d’éviter des doublons entre anciens et nouveaux espaces de références.

Sauvegarder la base et les clés de chiffrement. Les listes ERP sont limitées à 1000 dossiers, la réception à 250 ; les totaux financiers couvrent toute la base. Les offres gratuites ne garantissent pas une capacité ou une disponibilité illimitée.

## Ressources de la vitrine

Les MP3, portraits, sprites et polices référencés par la vitrine ont été repris du projet existant. `npm run media:check` vérifie les ressources de la vitrine et les pistes de narration.

## Vérifier

```sh
npm run typecheck
npm run lint
npm run build
npm test
npm run media:check
```

Les tests utilisent une base temporaire et un serveur de production réels, mais aucune clé externe ni SMS réel. `VERIFICATION.md` décrit les résultats, les contrôles mobiles et les intégrations qui restent à essayer avec les comptes de Rémi.
