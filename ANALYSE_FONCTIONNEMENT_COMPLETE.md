# Analyse Complète : Fonctionnement de l'Application de Gestion d'Incidents

**Date :** Décembre 2024  
**Version :** 1.0

---

## 📋 Table des Matières

1. [Vue d'Ensemble](#vue-densemble)
2. [Architecture Technique](#architecture-technique)
3. [Rôles et Permissions](#rôles-et-permissions)
4. [Workflow Complet des Incidents](#workflow-complet-des-incidents)
5. [Modules et Fonctionnalités](#modules-et-fonctionnalités)
6. [Flux de Données](#flux-de-données)
7. [Base de Données](#base-de-données)
8. [Sécurité et Authentification](#sécurité-et-authentification)
9. [Indicateurs de Performance](#indicateurs-de-performance)

---

## 🎯 Vue d'Ensemble

### **Qu'est-ce que cette application ?**

L'**Application de Gestion d'Incidents DSI** est une solution web complète pour la gestion des incidents informatiques au sein d'une organisation. Elle permet :

- Aux **utilisateurs** de signaler des problèmes (matériels ou applicatifs)
- À la **DSI** de gérer et assigner les incidents aux techniciens
- Aux **techniciens** de traiter et résoudre les incidents
- De **suivre** l'évolution de chaque incident en temps réel
- De **mesurer** les performances via des indicateurs (KPI)

### **Objectif Principal**

Centraliser et optimiser la gestion des incidents informatiques pour améliorer :
- La réactivité
- La traçabilité
- La mesure de performance
- La communication entre les parties

---

## 🏗️ Architecture Technique

### **Stack Technologique**

#### **Frontend**
- **React 19** : Framework JavaScript pour l'interface utilisateur
- **TypeScript** : Langage typé pour la sécurité et la maintenabilité
- **Tailwind CSS 4** : Framework CSS utilitaire pour le design
- **tRPC** : Communication RPC typée entre client et serveur
- **Wouter** : Routeur léger pour la navigation
- **shadcn/ui** : Composants UI réutilisables et accessibles
- **Lucide React** : Bibliothèque d'icônes SVG

#### **Backend**
- **Node.js** : Runtime JavaScript côté serveur
- **Express.js 4** : Framework web minimaliste
- **tRPC 11** : Framework RPC typé pour les API
- **Drizzle ORM** : ORM TypeScript moderne
- **PostgreSQL** : Base de données relationnelle

#### **Authentification**
- **Manus OAuth** : Authentification centralisée (optionnel)
- **JWT** : Tokens pour la gestion des sessions
- **Bcrypt** : Hashage des mots de passe

### **Architecture en Couches**

```
┌─────────────────────────────────────────────────────────┐
│                    COUCHE PRÉSENTATION                    │
│  ┌───────────────────────────────────────────────────┐   │
│  │  React Components (Pages, Components)            │   │
│  │  - User Interface                                 │   │
│  │  - Navigation                                     │   │
│  │  - Forms, Tables, Charts                          │   │
│  └───────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                        ↕ tRPC
┌─────────────────────────────────────────────────────────┐
│                    COUCHE LOGIQUE MÉTIER                 │
│  ┌───────────────────────────────────────────────────┐   │
│  │  tRPC Routers (server/routers.ts)                │   │
│  │  - Business Logic                                │   │
│  │  - Validation (Zod)                               │   │
│  │  - Permissions                                   │   │
│  └───────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                        ↕ Drizzle ORM
┌─────────────────────────────────────────────────────────┐
│                    COUCHE ACCÈS AUX DONNÉES              │
│  ┌───────────────────────────────────────────────────┐   │
│  │  Database Queries (server/db.ts)                  │   │
│  │  - CRUD Operations                               │   │
│  │  - Complex Queries                                │   │
│  │  - Transactions                                  │   │
│  └───────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                        ↕ SQL
┌─────────────────────────────────────────────────────────┐
│                    COUCHE DONNÉES                        │
│  ┌───────────────────────────────────────────────────┐   │
│  │  PostgreSQL Database                             │   │
│  │  - Tables (incidents, users, assets, etc.)       │   │
│  │  - Relations                                      │   │
│  │  - Indexes                                        │   │
│  └───────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## 👥 Rôles et Permissions

### **1. USER (Utilisateur)**

**Rôle :** `user`

**Permissions :**
- ✅ Créer des incidents (pour soi ou pour une autre personne)
- ✅ Voir ses propres incidents
- ✅ Ajouter des commentaires (publics)
- ✅ Uploader des pièces jointes
- ✅ Valider la résolution d'un incident
- ✅ Consulter la FAQ
- ✅ Voir ses actifs assignés (via "Éléments associés")

**Pages accessibles :**
- `/user-dashboard` : Tableau de bord utilisateur
- `/submit-incident` : Soumettre un incident
- `/my-incidents` : Mes incidents
- `/incident/:id` : Détails d'un incident (ses propres incidents)
- `/faq` : FAQ

**Restrictions :**
- ❌ Ne peut pas voir les commentaires internes
- ❌ Ne peut pas modifier le statut d'un incident
- ❌ Ne peut pas voir les incidents des autres utilisateurs
- ❌ Ne peut pas accéder à la gestion des actifs

---

### **2. DSI (Direction des Systèmes d'Information)**

**Rôle :** `dsi`

**Permissions :**
- ✅ Voir **tous** les incidents
- ✅ Assigner des incidents aux techniciens
- ✅ Réassigner des incidents
- ✅ Voir tous les commentaires (publics et internes)
- ✅ Créer et gérer les problèmes (Problems)
- ✅ Lier des incidents à des problèmes
- ✅ Créer et gérer les changements (Changes)
- ✅ Gérer les actifs (Parc/Assets)
- ✅ Gérer la FAQ
- ✅ Consulter les statistiques et KPI
- ✅ Configurer les SLA
- ✅ Voir l'historique complet de tous les incidents

**Pages accessibles :**
- `/dsi-dashboard` : Tableau de bord DSI
- `/dsi-incidents` : Gestion des incidents
- `/dsi-technicians` : Gestion des techniciens
- `/dsi-statistics` : Statistiques et KPI
- `/assets/:type?` : Gestion des actifs
- `/problems` : Gestion des problèmes
- `/changes` : Gestion des changements
- `/incident/:id` : Détails de n'importe quel incident
- `/faq` : Gestion de la FAQ

**Fonctionnalités spéciales :**
- Peut voir tous les incidents, même non assignés
- Peut assigner/réassigner des incidents
- Peut lier des incidents à des problèmes
- Peut configurer les SLA par priorité

---

### **3. TECHNICIAN (Technicien)**

**Rôle :** `technician`

**Permissions :**
- ✅ Voir les incidents **assignés directement** à lui
- ✅ Voir les incidents **liés à des problèmes** qui lui sont assignés
- ✅ Changer le statut des incidents (assigned → in_progress → resolved)
- ✅ Résoudre des incidents
- ✅ Ajouter des commentaires (automatiquement internes par défaut)
- ✅ Uploader des pièces jointes
- ✅ Voir les actifs (Parc/Assets)
- ✅ Créer et modifier des actifs
- ✅ Voir les problèmes qui lui sont assignés
- ✅ Voir les changements qui lui sont assignés
- ✅ Voir le SLA des incidents

**Pages accessibles :**
- `/technician-tasks` : Mes tâches
- `/assets/:type?` : Gestion des actifs
- `/problems` : Voir les problèmes
- `/changes` : Voir les changements
- `/incident/:id` : Détails des incidents assignés

**Restrictions :**
- ❌ Ne peut pas voir les incidents non assignés
- ❌ Ne peut pas assigner des incidents
- ❌ Ne peut pas lier des incidents à des problèmes (seul DSI peut)
- ❌ Ne peut pas voir les statistiques globales

**Fonctionnalités spéciales :**
- Les commentaires des techniciens sont automatiquement internes
- Peut résoudre des incidents liés à des problèmes qui lui sont assignés
- Voit automatiquement les incidents liés aux problèmes qui lui sont assignés

---

### **4. ADMIN (Administrateur)**

**Rôle :** `admin`

**Permissions :**
- ✅ **Toutes les permissions** de DSI, Technicien et User
- ✅ Gestion complète du système
- ✅ Gestion des utilisateurs et rôles
- ✅ Accès à toutes les fonctionnalités

**Pages accessibles :**
- Toutes les pages de l'application

---

## 🔄 Workflow Complet des Incidents

### **Cycle de Vie d'un Incident**

```
┌─────────────────────────────────────────────────────────┐
│                    CRÉATION (User)                       │
│  Statut: "open"                                         │
│  - User crée un incident                                │
│  - Peut associer un actif                               │
│  - Peut créer pour soi ou pour une autre personne       │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    ASSIGNATION (DSI)                     │
│  Statut: "assigned"                                     │
│  - DSI voit l'incident                                  │
│  - DSI assigne à un technicien                          │
│  - Peut lier à un problème (optionnel)                  │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    TRAITEMENT (Technicien)               │
│  Statut: "in_progress"                                  │
│  - Technicien prend en charge                           │
│  - Peut ajouter des commentaires internes               │
│  - Peut uploader des pièces jointes                      │
│  - Peut changer le statut (planned, pending)            │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    RÉSOLUTION (Technicien)                │
│  Statut: "resolved"                                     │
│  - Technicien résout l'incident                         │
│  - Ajoute des notes de résolution                       │
│  - Temps de résolution calculé automatiquement          │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    VALIDATION (User)                     │
│  Statut: "validated"                                    │
│  - User valide la résolution                            │
│  - Confirme que le problème est résolu                  │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    CLÔTURE (DSI - Optionnel)             │
│  Statut: "closed"                                       │
│  - DSI peut clôturer l'incident                         │
│  - Incident archivé                                     │
└─────────────────────────────────────────────────────────┘
```

### **Statuts Possibles**

1. **`open`** : Incident créé, en attente d'assignation
2. **`assigned`** : Incident assigné à un technicien
3. **`in_progress`** : Technicien travaille sur l'incident
4. **`planned`** : Incident planifié pour traitement ultérieur
5. **`pending`** : Incident en attente (information manquante, etc.)
6. **`resolved`** : Incident résolu par le technicien
7. **`validated`** : Résolution validée par l'utilisateur
8. **`closed`** : Incident clôturé (archivé)

### **Transitions de Statut Autorisées**

| De → À | Qui peut faire | Condition |
|--------|----------------|-----------|
| `open` → `assigned` | DSI | Assignation à un technicien |
| `assigned` → `in_progress` | Technicien | Prise en charge |
| `assigned` → `planned` | Technicien | Planification |
| `assigned` → `pending` | Technicien | Mise en attente |
| `in_progress` → `resolved` | Technicien | Résolution |
| `resolved` → `validated` | User | Validation |
| `validated` → `closed` | DSI | Clôture (optionnel) |

---

## 📦 Modules et Fonctionnalités

### **1. Module Incidents**

#### **Création d'Incident (User)**

**Page :** `/submit-incident`

**Fonctionnalités :**
- Formulaire de création avec :
  - Titre et description
  - Type (Matériel/Applicatif)
  - Catégorie (Téléphone, Ordinateur, Logiciel, Réseau, etc.)
  - Priorité (Basse, Moyenne, Haute, Critique)
  - Création pour soi ou pour une autre personne
  - Si "Une autre" : champs nom, email, téléphone
  - Sélection d'un actif associé (optionnel)
- Génération automatique d'un numéro de ticket (ex: `IN-00008`)
- Validation des champs obligatoires
- Redirection vers "Mes Incidents" après création

**Backend :**
- Route tRPC : `incidents.create`
- Fonction : `createIncident()` dans `server/db.ts`
- Génération du numéro de ticket : `generateTicketNumber()`
- Création d'un audit log : "INCIDENT_CREATED"

---

#### **Gestion des Incidents (DSI)**

**Page :** `/dsi-incidents`

**Fonctionnalités :**
- Liste de **tous** les incidents
- Filtres par statut, priorité, type
- Recherche par titre, description, numéro de ticket
- Assignation d'incidents aux techniciens
- Réassignation
- Vue détaillée de chaque incident (clic sur l'incident)
- Colonnes : Numéro, Titre, Type, Priorité, Statut, Durée, Date, Actions

**Backend :**
- Route tRPC : `incidents.list` (tous les incidents pour DSI)
- Route tRPC : `incidents.assign` (assignation)
- Route tRPC : `incidents.getTechnicians` (liste des techniciens)

---

#### **Mes Tâches (Technicien)**

**Page :** `/technician-tasks`

**Fonctionnalités :**
- Liste des incidents **assignés directement** au technicien
- Liste des incidents **liés à des problèmes** assignés au technicien
- KPI : Total, Assignés, En cours, Planifiés, En attente, Résolus, Fermés
- Filtres par statut (onglets)
- Recherche et filtres avancés
- Changement de statut inline (dropdown)
- Bouton "Prendre" pour passer de "assigned" à "in_progress"
- Bouton "Résoudre" pour résoudre un incident
- Affichage de la durée (heures et minutes)
- Indicateur d'urgence (rouge si > 3 heures)

**Backend :**
- Route tRPC : `incidents.list` (filtré pour technicien)
- Logique spéciale : inclut les incidents liés aux problèmes assignés
- Route tRPC : `incidents.updateStatus` (changement de statut)
- Route tRPC : `incidents.resolve` (résolution)

---

#### **Mes Incidents (User)**

**Page :** `/my-incidents`

**Fonctionnalités :**
- Liste des incidents créés par l'utilisateur
- Filtres par statut
- Recherche
- Vue détaillée de chaque incident
- Bouton "Valider la résolution" (si statut = "resolved")

**Backend :**
- Route tRPC : `incidents.list` (filtré par `submittedById`)

---

#### **Détails d'un Incident**

**Page :** `/incident/:id`

**Fonctionnalités complètes :**

1. **Informations principales :**
   - Titre, numéro de ticket, statut, priorité, type
   - Description
   - Dates (création, résolution, validation)
   - Technicien assigné
   - Actif associé (si lié)
   - Notes de résolution (si résolu)

2. **Informations SLA :**
   - Temps cible (SLA configuré)
   - Temps écoulé
   - Temps restant ou dépassé
   - Barre de progression colorée
   - Badge de statut (Dans les temps / Attention / En retard)

3. **Commentaires :**
   - Liste des commentaires (publics et internes selon permissions)
   - Formulaire pour ajouter un commentaire
   - Checkbox "Commentaire interne" (visible pour DSI/Technicien)
   - Les commentaires des techniciens sont automatiquement internes
   - Badge "Interne" pour les commentaires internes

4. **Historique :**
   - Timeline chronologique de toutes les actions
   - Icônes selon le type d'action
   - Nom de l'utilisateur, date/heure, détails
   - Actions : Création, Assignation, Changement de statut, Commentaires, Résolution, Validation, etc.

5. **Problème associé :**
   - Affichage du problème lié (si lié)
   - Bouton "Lier à un problème" (DSI uniquement)
   - Bouton "Délier du problème" (DSI uniquement)
   - Lien vers la page du problème

6. **Pièces jointes :**
   - Liste des fichiers uploadés
   - Upload de nouveaux fichiers
   - Téléchargement des fichiers
   - Suppression des fichiers (DSI/Admin)

**Backend :**
- Route tRPC : `incidents.getById`
- Route tRPC : `comments.list`
- Route tRPC : `comments.add`
- Route tRPC : `auditLogs.list`
- Route tRPC : `incidents.getProblems`
- Route tRPC : `problems.linkIncident`
- Route tRPC : `problems.unlinkIncident`
- Route tRPC : `attachments.list`
- Route tRPC : `attachments.upload`
- Route tRPC : `attachments.delete`
- Route tRPC : `sla.getStatus`

---

### **2. Module Actifs (Parc Informatique)**

**Page :** `/assets/:type?`

**Accessible à :** DSI et Technicien

**Fonctionnalités :**
- Gestion complète du parc informatique
- Catégories d'actifs :
  - Ordinateurs
  - Moniteurs
  - Logiciels
  - Dispositifs réseau
  - Périphériques
  - Imprimantes
  - Cartouches
  - Consommables
  - Téléphones
  - Rayonnages
  - Enceintes
  - PDU
  - Dispositifs passifs

**Pour chaque actif :**
- Numéro d'actif unique
- Nom, type, fabricant, modèle
- Numéro de série
- Statut (En service, En panne, En maintenance, Retiré)
- Localisation
- Utilisateur assigné
- Dates (achat, garantie)
- Notes
- Historique des incidents liés

**Actions :**
- Création d'actifs
- Modification d'actifs
- Changement de statut
- Assignation à un utilisateur
- Voir les incidents liés à un actif

**Backend :**
- Route tRPC : `assets.list`
- Route tRPC : `assets.create`
- Route tRPC : `assets.update`
- Route tRPC : `assets.updateStatus`
- Route tRPC : `assets.getIncidents`

---

### **3. Module FAQ**

**Page :** `/faq`

**Accessible à :** Tous (gestion pour DSI/Admin)

**Fonctionnalités :**
- **Onglet "Recherche"** : Recherche de articles par mots-clés
- **Onglet "Parcourir"** : Navigation par catégories
- **Onglet "Gérer"** (DSI/Admin uniquement) :
  - Création d'articles
  - Modification d'articles
  - Suppression d'articles
  - Publication/Dépublication

**Champs d'un article :**
- Titre
- Contenu (rich text)
- Catégorie
- Tags
- Statut de publication
- Compteur de vues

**Backend :**
- Route tRPC : `faq.list`
- Route tRPC : `faq.create`
- Route tRPC : `faq.update`
- Route tRPC : `faq.delete`
- Route tRPC : `faq.incrementViews`

---

### **4. Module Problèmes (Problems)**

**Page :** `/problems`

**Accessible à :** DSI, Technicien, Admin

**Fonctionnalités :**
- Création de problèmes (regroupement d'incidents)
- Gestion des problèmes
- Liaison d'incidents à un problème
- Assignation de problèmes à des techniciens
- Analyse du problème (symptômes, causes, impacts)
- Résolution automatique des incidents liés

**Champs d'un problème :**
- Titre, description
- Statut (Nouveau, En cours, Résolu, Fermé)
- Urgence, Impact, Priorité
- Durée totale
- Symptômes, Causes, Impacts
- Technicien assigné
- Incidents liés

**Résolution automatique :**
- Quand un problème passe à "Résolu" ou "Fermé"
- Tous les incidents liés sont automatiquement résolus
- Commentaire automatique ajouté à chaque incident
- Audit log créé pour chaque incident

**Backend :**
- Route tRPC : `problems.list`
- Route tRPC : `problems.create`
- Route tRPC : `problems.update`
- Route tRPC : `problems.delete`
- Route tRPC : `problems.linkIncident` (DSI uniquement)
- Route tRPC : `problems.unlinkIncident` (DSI uniquement)
- Route tRPC : `problems.getIncidents`

---

### **5. Module Changements (Changes)**

**Page :** `/changes`

**Accessible à :** DSI, Technicien, Admin

**Fonctionnalités :**
- Création de changements (interventions planifiées)
- Gestion des changements
- Workflow d'approbation (à améliorer)
- Plans de déploiement et de sauvegarde
- Checklist

**Champs d'un changement :**
- Titre, description
- Statut (Nouveau, Évaluation, Approuvé, Refusé, Test, Déploiement, Fermé)
- Urgence, Impact, Priorité
- Durée totale
- Plan de déploiement
- Plan de sauvegarde
- Checklist
- Impacts, Causes
- Demande d'approbation
- Demandeur, Assigné à

**Backend :**
- Route tRPC : `changes.list`
- Route tRPC : `changes.create`
- Route tRPC : `changes.update`
- Route tRPC : `changes.delete`

---

### **6. Module Statistiques (DSI)**

**Page :** `/dsi-statistics`

**Accessible à :** DSI, Admin

**Fonctionnalités :**
- **KPI principaux :**
  - Temps moyen de résolution
  - Taux de résolution
  - Taux de satisfaction (à implémenter)
  - Incidents ouverts
  - Incidents résolus
  - Incidents validés
  - Incidents fermés

- **Graphiques :**
  - Tendance des incidents (total, résolus, ouverts, validés, fermés)
  - Répartition par statut (intégré dans la courbe de tendance)
  - Évolution du temps de résolution
  - Répartition par priorité
  - Répartition par type

- **Filtres :**
  - Par période (date de début, date de fin)
  - Par technicien
  - Par type
  - Par priorité

**Backend :**
- Route tRPC : `incidents.getMetrics`
- Route tRPC : `incidents.list` (pour les graphiques)

---

## 🔄 Flux de Données

### **1. Création d'un Incident**

```
User (Frontend)
  ↓
  SubmitIncident.tsx
  ↓
  trpc.incidents.create.mutate()
  ↓
  tRPC Router (Backend)
  ↓
  incidents.create procedure
  ↓
  createIncident() (db.ts)
  ↓
  PostgreSQL Database
  ↓
  generateTicketNumber()
  ↓
  createAuditLog("INCIDENT_CREATED")
  ↓
  Return success
  ↓
  Frontend: Redirect to /my-incidents
```

---

### **2. Assignation d'un Incident**

```
DSI (Frontend)
  ↓
  Dashboard.tsx ou DSIIncidentsManagement.tsx
  ↓
  trpc.incidents.assign.mutate()
  ↓
  tRPC Router (Backend)
  ↓
  incidents.assign procedure
  ↓
  assignIncident() (db.ts)
  ↓
  - Update incident.assignedToId
  - Update incident.status to "assigned"
  - Create assignment record
  ↓
  createAuditLog("INCIDENT_ASSIGNED")
  ↓
  Return success
  ↓
  Frontend: Refresh incidents list
```

---

### **3. Résolution d'un Incident**

```
Technicien (Frontend)
  ↓
  TechnicianTasks.tsx ou IncidentDetails.tsx
  ↓
  trpc.incidents.resolve.mutate()
  ↓
  tRPC Router (Backend)
  ↓
  incidents.resolve procedure
  ↓
  resolveIncident() (db.ts)
  ↓
  - Update incident.status to "resolved"
  - Set incident.resolvedAt
  - Calculate resolutionTimeHours
  - Create resolution record
  ↓
  createAuditLog("INCIDENT_RESOLVED")
  ↓
  Return success
  ↓
  Frontend: Update UI
```

---

### **4. Résolution Automatique via Problème**

```
Technicien ou DSI (Frontend)
  ↓
  Problems.tsx
  ↓
  trpc.problems.update.mutate({ status: "resolved" })
  ↓
  tRPC Router (Backend)
  ↓
  problems.update procedure
  ↓
  updateProblem() (db.ts)
  ↓
  - Update problem.status to "resolved"
  ↓
  IF status === "resolved" OR "closed":
    - Get all linked incidents (getProblemIncidents)
    - FOR EACH incident:
      - resolveIncident() (automatic)
      - addComment("Résolu automatiquement via le problème...")
      - createAuditLog("AUTO_RESOLVED")
  ↓
  Return success
  ↓
  Frontend: Update UI
```

---

### **5. Ajout d'un Commentaire**

```
User/Technicien/DSI (Frontend)
  ↓
  IncidentDetails.tsx
  ↓
  trpc.comments.add.mutate()
  ↓
  tRPC Router (Backend)
  ↓
  comments.add procedure
  ↓
  addComment() (db.ts)
  ↓
  - Insert comment record
  - Set isInternal if technician (default)
  ↓
  createAuditLog("COMMENT_ADDED")
  ↓
  Return success
  ↓
  Frontend: Refresh comments list
```

---

## 🗄️ Base de Données

### **Tables Principales**

#### **1. users**
- Gestion des utilisateurs et authentification
- Champs : `id`, `openId`, `name`, `email`, `role`, `department`, `isActive`, `password_hash`

#### **2. incidents**
- Stockage des incidents
- Champs : `id`, `ticketNumber`, `title`, `description`, `type`, `category`, `priority`, `status`, `submittedById`, `assignedToId`, `assetId`, `createdAt`, `resolvedAt`, `validatedAt`, `closedAt`, `resolutionTimeHours`

#### **3. assets**
- Gestion du parc informatique
- Champs : `id`, `assetNumber`, `name`, `type`, `manufacturer`, `model`, `serialNumber`, `status`, `location`, `assignedToId`, `purchaseDate`, `warrantyExpiry`, `notes`

#### **4. assignments**
- Historique des assignations
- Champs : `id`, `incidentId`, `assignedById`, `assignedToId`, `assignedAt`, `reassignedAt`, `notes`, `isActive`

#### **5. resolutions**
- Historique des résolutions
- Champs : `id`, `incidentId`, `resolvedById`, `resolutionNotes`, `resolutionTimeHours`, `resolvedAt`

#### **6. comments**
- Commentaires sur les incidents
- Champs : `id`, `incidentId`, `userId`, `content`, `isInternal`, `createdAt`, `updatedAt`

#### **7. incidentAttachments**
- Pièces jointes des incidents
- Champs : `id`, `incidentId`, `fileName`, `filePath`, `fileSize`, `mimeType`, `uploadedById`, `uploadedAt`

#### **8. auditLogs**
- Logs d'audit de toutes les actions
- Champs : `id`, `incidentId`, `userId`, `action`, `details`, `createdAt`

#### **9. problems**
- Problèmes (regroupement d'incidents)
- Champs : `id`, `title`, `description`, `status`, `urgency`, `impact`, `priority`, `category`, `totalDuration`, `symptoms`, `causes`, `impacts`, `assignedToId`, `createdById`, `resolvedAt`, `closedAt`

#### **10. problemIncidents**
- Liaison incidents-problèmes (many-to-many)
- Champs : `id`, `problemId`, `incidentId`, `linkedById`, `linkedAt`

#### **11. changes**
- Changements (interventions planifiées)
- Champs : `id`, `title`, `description`, `status`, `urgency`, `impact`, `priority`, `category`, `totalDuration`, `deploymentPlan`, `backupPlan`, `checklist`, `impacts`, `causes`, `approvalRequest`, `createdById`, `assignedToId`, `requesterId`

#### **12. faqArticles**
- Articles de la FAQ
- Champs : `id`, `title`, `content`, `category`, `tags`, `views`, `isPublished`, `createdById`, `createdAt`, `updatedAt`

#### **13. slaConfig**
- Configuration des SLA par priorité
- Champs : `id`, `priority`, `targetResolutionHours`, `warningThreshold`, `createdAt`, `updatedAt`

---

## 🔐 Sécurité et Authentification

### **Authentification**

1. **Méthodes supportées :**
   - Manus OAuth (optionnel)
   - Authentification locale (email/mot de passe + bcrypt)

2. **Sessions :**
   - JWT tokens stockés dans des cookies HTTP-only
   - Expiration automatique
   - Refresh tokens (si implémenté)

3. **Protection des routes :**
   - Middleware d'authentification sur toutes les routes protégées
   - Vérification du token JWT
   - Redirection vers `/login` si non authentifié

### **Contrôle d'Accès (RBAC)**

1. **Vérification des rôles :**
   - Chaque route tRPC vérifie le rôle de l'utilisateur
   - Permissions granulaires par fonctionnalité

2. **Filtrage des données :**
   - Users : voient uniquement leurs incidents
   - Technicians : voient les incidents assignés + incidents liés aux problèmes assignés
   - DSI/Admin : voient tous les incidents

3. **Commentaires internes :**
   - Filtrés côté backend selon le rôle
   - Users : ne voient pas les commentaires internes
   - Technicians/DSI/Admin : voient tous les commentaires

### **Validation des Données**

- **Zod** : Validation des inputs côté backend
- **TypeScript** : Typage strict côté frontend et backend
- **Sanitization** : Nettoyage des inputs pour éviter les injections

---

## 📊 Indicateurs de Performance

### **KPI Calculés**

1. **Temps Moyen de Résolution :**
   - Moyenne de `resolutionTimeHours` pour tous les incidents résolus
   - Calcul : `SUM(resolutionTimeHours) / COUNT(resolved incidents)`

2. **Taux de Résolution :**
   - Pourcentage d'incidents résolus sur le total
   - Calcul : `(COUNT(resolved) / COUNT(total)) * 100`

3. **Taux de Satisfaction :**
   - Moyenne des notes de satisfaction (à implémenter)
   - Calcul : `AVG(satisfaction rating)`

4. **Incidents par Statut :**
   - Comptage par statut (open, assigned, in_progress, resolved, validated, closed)

5. **Incidents par Priorité :**
   - Distribution : low, medium, high, critical

6. **Incidents par Type :**
   - Distribution : hardware, software

7. **Performance par Technicien :**
   - Temps moyen de résolution par technicien
   - Nombre d'incidents résolus par technicien

8. **SLA Compliance :**
   - Pourcentage d'incidents résolus dans les délais SLA
   - Calcul basé sur `slaConfig` et `resolutionTimeHours`

---

## 🔄 Interactions Entre Modules

### **Incidents ↔ Actifs**
- Un incident peut être lié à un actif (`assetId`)
- Affichage de l'actif dans les détails de l'incident
- Historique des incidents par actif

### **Incidents ↔ Problèmes**
- Plusieurs incidents peuvent être liés à un problème
- Résolution automatique des incidents quand le problème est résolu
- Affichage du problème dans les détails de l'incident

### **Incidents ↔ Commentaires**
- Chaque incident peut avoir plusieurs commentaires
- Commentaires publics et internes
- Filtrage selon les permissions

### **Incidents ↔ Pièces Jointes**
- Chaque incident peut avoir plusieurs pièces jointes
- Upload, téléchargement, suppression
- Stockage local (peut être amélioré avec cloud storage)

### **Incidents ↔ Historique (Audit Logs)**
- Chaque action sur un incident crée un audit log
- Timeline complète de l'évolution de l'incident
- Traçabilité complète

### **Incidents ↔ SLA**
- Chaque incident a un SLA basé sur sa priorité
- Calcul automatique du temps restant
- Alertes visuelles (vert/orange/rouge)

---

## 🎨 Interface Utilisateur

### **Design System**

- **Couleurs :**
  - Bleu : Actions principales, liens
  - Vert : Succès, validation
  - Rouge : Erreurs, urgences
  - Orange : Alertes, attention
  - Gris : Neutre, désactivé

- **Composants UI :**
  - Cards : Conteneurs pour les sections
  - Badges : Statuts, priorités, types
  - Buttons : Actions principales et secondaires
  - Tables : Listes d'incidents, actifs, etc.
  - Forms : Formulaires de création/édition
  - Dialogs : Modales pour les actions
  - Charts : Graphiques pour les statistiques

### **Navigation**

- **Sidebar :** Navigation principale selon le rôle
- **Breadcrumbs :** Fil d'Ariane pour la navigation
- **Header :** Informations utilisateur, déconnexion

### **Responsive Design**

- **Desktop :** Interface complète avec sidebar
- **Tablet :** Sidebar collapsible
- **Mobile :** Menu hamburger, interface adaptée

---

## 🚀 Fonctionnalités Avancées

### **1. Résolution Automatique**

Quand un problème est résolu :
- Tous les incidents liés sont automatiquement résolus
- Commentaire automatique ajouté
- Audit log créé pour chaque incident

### **2. SLA et Alertes**

- Configuration des SLA par priorité
- Calcul automatique du temps restant
- Alertes visuelles (barre de progression, badges)
- Statut : Dans les temps / Attention / En retard

### **3. Historique Complet**

- Timeline chronologique de toutes les actions
- Icônes selon le type d'action
- Détails complets (utilisateur, date, heure, détails)

### **4. Commentaires Internes**

- Techniciens : commentaires automatiquement internes
- Filtrage selon les permissions
- Badge "Interne" pour identification

### **5. Liaison Incidents-Problèmes**

- Regroupement d'incidents similaires
- Résolution en masse
- Analyse centralisée

---

## 📈 Évolutions Futures

### **Priorité 2 (À implémenter) :**
1. Templates de résolution
2. Satisfaction client
3. Recherche avancée
4. Export amélioré

### **Priorité 3 (Optionnel) :**
1. Vue Kanban pour techniciens
2. Suivi du temps
3. Notifications push en temps réel
4. Intégrations (API REST, Webhooks)
5. Dashboard personnalisable
6. Thèmes personnalisables

---

## 🎯 Conclusion

Cette application est une **solution complète et moderne** pour la gestion des incidents informatiques. Elle offre :

- ✅ **Workflow complet** : De la création à la clôture
- ✅ **Gestion multi-rôles** : User, DSI, Technicien, Admin
- ✅ **Fonctionnalités avancées** : Commentaires, pièces jointes, historique, SLA
- ✅ **Modules complémentaires** : Actifs, FAQ, Problèmes, Changements
- ✅ **Indicateurs de performance** : KPI et statistiques
- ✅ **Sécurité** : Authentification, RBAC, validation
- ✅ **Traçabilité** : Audit logs complets

L'application est **fonctionnelle et prête pour la production**, avec des possibilités d'amélioration continue.

---

**Dernière mise à jour :** Décembre 2024





























