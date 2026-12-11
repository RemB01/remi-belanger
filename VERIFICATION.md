# Vérification de la V79 autonome

## Contrôles locaux

- Compilation de production Next.js et vérification TypeScript.
- 41 tests automatisés avec une base SQLite temporaire. Couverture des routes publiques FR/EN, de la session Google simulée, des brouillons, de l’agenda, des stocks, des imports CSV/OFX et des liens SMS.
- Contrôles du nouveau calendrier, de l’heure de Montréal en été et en hiver, de la création d’un PNG au-delà de 24 h et du passage obligatoire par la validation. Publication confirmée avec un webhook simulé, vérification de l’absence de doublon au passage suivant. Contrôles de la qualification des prospects, du délai de relance, du code de parrainage stable et de la marge avec coût horaire figé.
- `npm run media:check` retrouve les 151 ressources vocales et visuelles référencées.
- ESLint termine sans erreur. Quatre avertissements sont présents dans les composants existants.

- Dans Chromium, le logo, la voix après « Découvrir l’expérience », l’exemple de toiture et les quatre services ont été vérifiés à 320 × 568, 390 × 844 et 1440 × 900.
- Quatre demandes ont été soumises depuis le vrai formulaire FR/EN sur un serveur Next.js de production avec une base SQLite temporaire. Les demandes apparaissent en Réception et chaque avis est préparé pour la boîte info avec le statut « À valider ». Deux soumissions concurrentes avec la même clé produisent une référence unique et un seul avis. La connexion Google de Rémi et le transfert du brouillon vers Gmail restent à vérifier avec ses identifiants de production.

- Aperçu du tableau de bord FR/EN vérifié dans Chromium à 320, 390 et 1440 px. Contrôles des modules, du retour à la liste des demandes, de l’agenda, des assistants et de l’ouverture de la facture imprimable.

## Mise en service

Suivre le README et renseigner les valeurs dans `.env.local`. L’archive fournit uniquement `.env.example`. Les tests n’effectuent aucune publication, prise de contact ni ouverture de compte réel.

- L’automatisation réelle dépend des identifiants et autorisations des canaux choisis et de l’exécution régulière du planificateur. Facebook, Google Business, Gmail, SMTP et Turso ne sont pas connectés par l’archive.
- Le lien SMS s’ouvre dans l’application Messages. La livraison n’est pas simulée. Les forfaits mobiles et la validation sur iPhone et Android réels sont à la charge de l’installation.
- Le mode commercial à coût d’abonnement nul peut tourner sur une machine existante. Les conditions de Vercel Hobby excluent l’usage commercial.
