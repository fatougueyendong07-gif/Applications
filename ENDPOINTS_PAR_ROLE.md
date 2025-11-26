# 📋 Endpoints par Rôle Utilisateur

Ce document liste tous les endpoints (routes frontend et API tRPC) accessibles pour chaque type d'utilisateur.

---

## 🔵 **USER (Utilisateur Standard)**

### **Routes Frontend (Pages)**
- ✅ `/` - Page d'accueil (landing page si non connecté, dashboard si connecté)
- ✅ `/login` - Page de connexion
- ✅ `/user-dashboard` - Tableau de bord utilisateur
- ✅ `/submit-incident` - Créer un nouvel incident
- ✅ `/my-incidents` - Liste de mes incidents
- ✅ `/incident/:id` - Détails d'un incident (uniquement ses propres incidents)
- ✅ `/faq` - Consulter la FAQ

### **Endpoints API tRPC**

#### **Auth**
- `auth.me` - Obtenir les informations de l'utilisateur connecté
- `auth.logout` - Déconnexion

#### **Incidents**
- `incidents.create` - Créer un incident (pour soi ou pour une autre personne)
- `incidents.list` - Lister ses propres incidents uniquement (filtré automatiquement par `submittedById`)
- `incidents.getById` - Obtenir un incident par ID (uniquement ses propres incidents)
- `incidents.getByTicketNumber` - Obtenir un incident par numéro de ticket (uniquement ses propres incidents)
- `incidents.validate` - Valider la résolution d'un incident (uniquement les incidents qu'il a créés)

#### **Comments**
- `comments.add` - Ajouter un commentaire public à un incident (uniquement ses propres incidents)
- `comments.list` - Lister les commentaires d'un incident (uniquement commentaires publics pour ses propres incidents)

#### **Attachments**
- `attachments.upload` - Uploader une pièce jointe (uniquement pour ses propres incidents)
- `attachments.list` - Lister les pièces jointes d'un incident (uniquement ses propres incidents)
- `attachments.delete` - Supprimer une pièce jointe (uniquement ses propres pièces jointes)

#### **Users**
- `users.listActive` - Lister les utilisateurs actifs (pour créer un incident pour quelqu'un d'autre)

#### **FAQ**
- `faq.list` - Lister les articles FAQ
- `faq.getById` - Obtenir un article FAQ par ID
- `faq.incrementViews` - Incrémenter le nombre de vues d'un article

#### **SLA**
- `sla.getStatus` - Obtenir le statut SLA d'un incident (uniquement ses propres incidents)

### **Restrictions**
- ❌ Ne peut pas voir les incidents des autres utilisateurs
- ❌ Ne peut pas voir les commentaires internes
- ❌ Ne peut pas modifier le statut d'un incident
- ❌ Ne peut pas assigner des incidents
- ❌ Ne peut pas accéder à la gestion des actifs (sauf consultation via "Éléments associés")

---

## 🟢 **DSI (Direction des Systèmes d'Information)**

### **Routes Frontend (Pages)**
- ✅ `/` - Page d'accueil
- ✅ `/login` - Page de connexion
- ✅ `/dsi-dashboard` - Tableau de bord DSI (gestion complète)
- ✅ `/dsi-incidents` - Gestion de tous les incidents
- ✅ `/dsi-technicians` - Gestion des techniciens
- ✅ `/dsi-statistics` - Statistiques et KPI
- ✅ `/submit-incident` - Créer un incident
- ✅ `/my-incidents` - Liste des incidents (tous les incidents)
- ✅ `/incident/:id` - Détails de n'importe quel incident
- ✅ `/assets/:type?` - Gestion complète des actifs (Parc)
- ✅ `/problems` - Gestion des problèmes
- ✅ `/changes` - Gestion des changements
- ✅ `/faq` - Gestion de la FAQ

### **Endpoints API tRPC**

#### **Auth**
- `auth.me` - Obtenir les informations de l'utilisateur connecté
- `auth.logout` - Déconnexion

#### **Incidents**
- `incidents.create` - Créer un incident
- `incidents.list` - Lister **tous** les incidents (pas de filtre automatique)
- `incidents.getById` - Obtenir n'importe quel incident par ID
- `incidents.getByTicketNumber` - Obtenir n'importe quel incident par numéro de ticket
- `incidents.assign` - Assigner un incident à un technicien
- `incidents.updateStatus` - Modifier le statut de n'importe quel incident
- `incidents.resolve` - Résoudre n'importe quel incident
- `incidents.validate` - Valider la résolution d'un incident
- `incidents.getProblems` - Obtenir les problèmes liés à un incident
- `incidents.getMetrics` - Obtenir les métriques et statistiques globales
- `incidents.getTechnicianPerformance` - Obtenir les performances d'un technicien
- `incidents.getTechnicians` - Obtenir la liste des techniciens
- `incidents.updateTechnician` - Mettre à jour les informations d'un technicien
- `incidents.getAuditLogs` - Obtenir l'historique complet d'un incident

#### **Comments**
- `comments.add` - Ajouter un commentaire (peut être public ou interne)
- `comments.list` - Lister tous les commentaires (publics et internes)

#### **Attachments**
- `attachments.upload` - Uploader une pièce jointe pour n'importe quel incident
- `attachments.list` - Lister les pièces jointes de n'importe quel incident
- `attachments.delete` - Supprimer n'importe quelle pièce jointe

#### **Assets (Parc)**
- `assets.list` - Lister tous les actifs
- `assets.getById` - Obtenir un actif par ID
- `assets.getByNumber` - Obtenir un actif par numéro
- `assets.create` - Créer un actif
- `assets.update` - Mettre à jour un actif
- `assets.updateStatus` - Mettre à jour le statut d'un actif
- `assets.getIncidents` - Obtenir les incidents liés à un actif

#### **Problems**
- `problems.list` - Lister tous les problèmes
- `problems.getById` - Obtenir un problème par ID
- `problems.create` - Créer un problème
- `problems.update` - Mettre à jour un problème
- `problems.delete` - Supprimer un problème
- `problems.linkIncident` - Lier un incident à un problème
- `problems.unlinkIncident` - Délier un incident d'un problème
- `problems.getIncidents` - Obtenir les incidents liés à un problème

#### **Changes**
- `changes.list` - Lister tous les changements
- `changes.getById` - Obtenir un changement par ID
- `changes.create` - Créer un changement
- `changes.update` - Mettre à jour un changement
- `changes.delete` - Supprimer un changement

#### **FAQ**
- `faq.list` - Lister tous les articles FAQ
- `faq.getById` - Obtenir un article FAQ par ID
- `faq.create` - Créer un article FAQ
- `faq.update` - Mettre à jour un article FAQ
- `faq.delete` - Supprimer un article FAQ
- `faq.incrementViews` - Incrémenter le nombre de vues

#### **Users**
- `users.listActive` - Lister tous les utilisateurs actifs

#### **SLA**
- `sla.getConfig` - Obtenir la configuration SLA pour une priorité
- `sla.getAllConfigs` - Obtenir toutes les configurations SLA
- `sla.updateConfig` - Mettre à jour la configuration SLA
- `sla.getStatus` - Obtenir le statut SLA d'un incident

#### **Manufacturers, Networks, Models, etc.**
- Accès complet à tous les endpoints de gestion des référentiels (manufacturers, networks, models, groups, statuses, publishers, softwareCategories, updateSources)

---

## 🟡 **TECHNICIAN (Technicien)**

### **Routes Frontend (Pages)**
- ✅ `/` - Page d'accueil
- ✅ `/login` - Page de connexion
- ✅ `/technician-tasks` - Mes tâches (incidents assignés)
- ✅ `/incident/:id` - Détails des incidents assignés (directement ou via problèmes)
- ✅ `/assets/:type?` - Gestion des actifs (peut créer et modifier)
- ✅ `/problems` - Voir les problèmes qui lui sont assignés
- ✅ `/changes` - Voir les changements qui lui sont assignés

### **Endpoints API tRPC**

#### **Auth**
- `auth.me` - Obtenir les informations de l'utilisateur connecté
- `auth.logout` - Déconnexion

#### **Incidents**
- `incidents.list` - Lister les incidents assignés directement OU liés à des problèmes qui lui sont assignés
- `incidents.getById` - Obtenir un incident par ID (uniquement incidents assignés)
- `incidents.getByTicketNumber` - Obtenir un incident par numéro de ticket (uniquement incidents assignés)
- `incidents.updateStatus` - Modifier le statut d'un incident (uniquement incidents assignés)
- `incidents.resolve` - Résoudre un incident (uniquement incidents assignés directement ou via problèmes)
- `incidents.getProblems` - Obtenir les problèmes liés à un incident (uniquement incidents assignés)
- `incidents.getAuditLogs` - Obtenir l'historique d'un incident (uniquement incidents assignés)

#### **Comments**
- `comments.add` - Ajouter un commentaire (automatiquement interne par défaut)
- `comments.list` - Lister les commentaires d'un incident (uniquement incidents assignés)

#### **Attachments**
- `attachments.upload` - Uploader une pièce jointe (uniquement pour incidents assignés)
- `attachments.list` - Lister les pièces jointes d'un incident (uniquement incidents assignés)
- `attachments.delete` - Supprimer une pièce jointe (uniquement ses propres pièces jointes)

#### **Assets (Parc)**
- `assets.list` - Lister tous les actifs
- `assets.getById` - Obtenir un actif par ID
- `assets.getByNumber` - Obtenir un actif par numéro
- `assets.create` - Créer un actif
- `assets.update` - Mettre à jour un actif
- `assets.updateStatus` - Mettre à jour le statut d'un actif
- `assets.getIncidents` - Obtenir les incidents liés à un actif

#### **Problems**
- `problems.list` - Lister les problèmes (filtre automatique pour voir ceux qui lui sont assignés)
- `problems.getById` - Obtenir un problème par ID (uniquement ceux qui lui sont assignés)
- `problems.getIncidents` - Obtenir les incidents liés à un problème (uniquement problèmes assignés)

#### **Changes**
- `changes.list` - Lister les changements (filtre automatique pour voir ceux qui lui sont assignés)
- `changes.getById` - Obtenir un changement par ID (uniquement ceux qui lui sont assignés)

#### **Users**
- `users.listActive` - Lister les utilisateurs actifs

#### **SLA**
- `sla.getStatus` - Obtenir le statut SLA d'un incident (uniquement incidents assignés)

### **Restrictions**
- ❌ Ne peut pas voir les incidents non assignés
- ❌ Ne peut pas assigner des incidents
- ❌ Ne peut pas créer/modifier/supprimer des problèmes (seulement voir ceux assignés)
- ❌ Ne peut pas créer/modifier/supprimer des changements (seulement voir ceux assignés)
- ❌ Ne peut pas voir les statistiques globales
- ❌ Ne peut pas lier des incidents à des problèmes (seul DSI peut)

### **Fonctionnalités Spéciales**
- ✅ Les commentaires sont automatiquement marqués comme internes
- ✅ Voit automatiquement les incidents liés aux problèmes qui lui sont assignés
- ✅ Peut résoudre des incidents liés à des problèmes qui lui sont assignés

---

## 🔴 **ADMIN (Administrateur)**

### **Routes Frontend (Pages)**
- ✅ **Toutes les pages** de l'application (accès complet)

### **Endpoints API tRPC**
- ✅ **Tous les endpoints** accessibles aux autres rôles
- ✅ Accès complet à toutes les fonctionnalités

### **Permissions Spéciales**
- ✅ Peut clôturer des incidents (`incidents.close`)
- ✅ Peut valider n'importe quel incident (même s'il n'est pas le créateur)
- ✅ Accès complet à toutes les fonctionnalités DSI, Technicien et User

---

## 📝 **Notes Importantes**

### **Filtrage Automatique**
- Les endpoints `incidents.list` appliquent automatiquement des filtres selon le rôle :
  - **User** : Filtre par `submittedById = user.id`
  - **Technician** : Filtre par `assignedToId = user.id` + incidents liés aux problèmes assignés
  - **DSI/Admin** : Aucun filtre (voit tous les incidents)

### **Permissions sur les Incidents**
Pour accéder à un incident spécifique (`getById`, `getByTicketNumber`), l'utilisateur doit être :
- Le créateur de l'incident (submitter)
- Le technicien assigné (assignee)
- DSI ou Admin

### **Commentaires Internes vs Publics**
- **User** : Ne peut voir que les commentaires publics
- **DSI/Admin/Technician** : Peuvent voir tous les commentaires (publics et internes)
- **Technician** : Ses commentaires sont automatiquement internes

### **Base URL API**
Tous les endpoints tRPC sont accessibles via :
```
POST /api/trpc/{router}.{procedure}
```

Exemple :
```
POST /api/trpc/incidents.create
POST /api/trpc/incidents.list
POST /api/trpc/auth.me
```

---

## 🔐 **Authentification**

Tous les endpoints (sauf `auth.me` et `auth.logout`) nécessitent une authentification via cookie de session.

Les endpoints `protectedProcedure` vérifient automatiquement :
1. L'authentification de l'utilisateur
2. Les permissions selon le rôle
3. Les restrictions d'accès aux ressources


























