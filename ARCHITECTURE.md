# Application de Gestion d'Incidents DSI - Architecture et Technologies

## 1. Vue d'Ensemble du Projet

L'**Application de Gestion d'Incidents DSI** est une solution complète de ticketing et de gestion des incidents informatiques. Elle permet aux employés de signaler des problèmes (matériels ou applicatifs), à la DSI de les attribuer à des techniciens, et à l'utilisateur initial de valider la résolution. L'application mesure les indicateurs de performance clés tels que le temps de résolution des incidents.

### Flux de Travail Principal

1. **Soumission d'Incident :** Un utilisateur signale un problème (matériel ou applicatif) via un formulaire.
2. **Alerte DSI :** La DSI reçoit une notification et voit l'incident dans son tableau de bord.
3. **Attribution :** La DSI attribue l'incident à un membre de son équipe (technicien).
4. **Résolution :** Le technicien travaille sur la résolution et met à jour le statut.
5. **Validation :** L'utilisateur initial valide que le problème est résolu.
6. **Clôture :** L'incident est clôturé et le temps de résolution est enregistré.

---

## 2. Stack Technologique Proposé

### Frontend
- **React 19** : Framework JavaScript moderne pour construire l'interface utilisateur.
- **Tailwind CSS 4** : Framework CSS utilitaire pour un design responsive et moderne.
- **TypeScript** : Langage typé pour une meilleure maintenabilité et sécurité.
- **Wouter** : Routeur léger et performant pour la navigation.
- **shadcn/ui** : Composants UI réutilisables et accessibles.
- **Lucide React** : Icônes SVG modernes et légères.

### Backend
- **Express.js 4** : Framework web minimaliste et flexible.
- **tRPC 11** : Framework RPC typé pour une communication client-serveur sécurisée.
- **Node.js** : Runtime JavaScript côté serveur.

### Base de Données
- **MySQL / TiDB** : Base de données relationnelle robuste et scalable.
- **Drizzle ORM** : ORM TypeScript moderne avec migrations intégrées.

### Authentification
- **Manus OAuth** : Système d'authentification centralisé et sécurisé.
- **JWT** : Tokens pour la gestion des sessions.

### Notifications et Alertes
- **Manus Built-in Notification API** : Service de notification intégré.
- **Email** : Notifications par email pour les alertes importantes.

### Stockage de Fichiers
- **Amazon S3 (ou compatible)** : Stockage cloud pour les pièces jointes et documents.

### Outils de Développement
- **Vite** : Bundler et dev server ultra-rapide.
- **pnpm** : Gestionnaire de paquets performant.
- **Drizzle Kit** : Outil de migration de base de données.

---

## 3. Architecture Système

### Diagramme d'Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client (React + Tailwind)                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Pages:                                               │   │
│  │ - Home (Landing)                                     │   │
│  │ - SubmitIncident (Formulaire de soumission)         │   │
│  │ - DashboardDSI (Gestion par la DSI)                 │   │
│  │ - DashboardTechnician (Gestion par technicien)      │   │
│  │ - MyIncidents (Suivi utilisateur)                   │   │
│  │ - IncidentDetail (Détails et commentaires)          │   │
│  │ - Analytics (Indicateurs de performance)            │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↕ tRPC
┌─────────────────────────────────────────────────────────────┐
│              Backend (Express + tRPC + Node.js)             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Routers:                                             │   │
│  │ - incidents.create (Soumission)                      │   │
│  │ - incidents.list (Liste)                            │   │
│  │ - incidents.assign (Attribution)                    │   │
│  │ - incidents.resolve (Résolution)                    │   │
│  │ - incidents.validate (Validation)                   │   │
│  │ - incidents.getMetrics (Indicateurs)                │   │
│  │ - comments.add (Commentaires)                       │   │
│  │ - notifications.send (Alertes)                      │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↕ SQL
┌─────────────────────────────────────────────────────────────┐
│            Base de Données (MySQL / TiDB)                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Tables:                                              │   │
│  │ - users (Utilisateurs)                              │   │
│  │ - incidents (Incidents)                             │   │
│  │ - assignments (Attributions)                        │   │
│  │ - resolutions (Résolutions)                         │   │
│  │ - comments (Commentaires)                           │   │
│  │ - audit_logs (Logs d'audit)                         │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Modèle de Données Conceptuel

**Utilisateurs (users)**
- `id` : Identifiant unique
- `openId` : Identifiant OAuth Manus
- `name` : Nom complet
- `email` : Adresse email
- `role` : Rôle (user, dsi, technician, admin)
- `department` : Département (optionnel)
- `createdAt` : Date de création
- `updatedAt` : Dernière mise à jour

**Incidents (incidents)**
- `id` : Identifiant unique
- `ticketNumber` : Numéro de ticket unique
- `title` : Titre du problème
- `description` : Description détaillée
- `type` : Type (hardware, software)
- `category` : Catégorie (téléphone, ordinateur, logiciel, réseau, etc.)
- `priority` : Priorité (low, medium, high, critical)
- `status` : Statut (open, assigned, in_progress, resolved, validated, closed)
- `submittedBy` : ID de l'utilisateur qui a soumis
- `assignedTo` : ID du technicien assigné
- `createdAt` : Date de création
- `resolvedAt` : Date de résolution (nullable)
- `validatedAt` : Date de validation (nullable)
- `closedAt` : Date de clôture (nullable)
- `resolutionTime` : Temps de résolution en heures (calculé)

**Attributions (assignments)**
- `id` : Identifiant unique
- `incidentId` : Référence à l'incident
- `assignedBy` : ID de la DSI qui a assigné
- `assignedTo` : ID du technicien
- `assignedAt` : Date d'assignation
- `reassignedAt` : Date de réassignation (nullable)
- `notes` : Notes d'assignation

**Résolutions (resolutions)**
- `id` : Identifiant unique
- `incidentId` : Référence à l'incident
- `resolvedBy` : ID du technicien qui a résolu
- `resolutionNotes` : Notes de résolution
- `resolutionTime` : Temps pris pour résoudre
- `resolvedAt` : Date de résolution

**Commentaires (comments)**
- `id` : Identifiant unique
- `incidentId` : Référence à l'incident
- `userId` : ID de l'auteur
- `content` : Contenu du commentaire
- `createdAt` : Date de création
- `updatedAt` : Dernière mise à jour

**Logs d'Audit (audit_logs)**
- `id` : Identifiant unique
- `incidentId` : Référence à l'incident
- `userId` : ID de l'utilisateur
- `action` : Action effectuée
- `details` : Détails de l'action
- `createdAt` : Date de l'action

---

## 4. Rôles et Permissions

| Rôle | Permissions |
|------|-------------|
| **User** | Soumettre incident, voir ses incidents, ajouter commentaires, valider résolution |
| **DSI** | Voir tous les incidents, assigner aux techniciens, voir le dashboard DSI |
| **Technician** | Voir les incidents assignés, mettre à jour le statut, ajouter commentaires, résoudre |
| **Admin** | Accès complet, gérer les utilisateurs, voir les analytics avancées |

---

## 5. Indicateurs de Performance (KPI)

1. **Temps Moyen de Résolution** : Moyenne du temps entre la soumission et la validation.
2. **Incidents Ouverts** : Nombre d'incidents en cours.
3. **Taux de Résolution** : Pourcentage d'incidents résolus et validés.
4. **Incidents par Catégorie** : Distribution des incidents par type.
5. **Performance par Technicien** : Temps moyen de résolution par technicien.
6. **SLA Compliance** : Respect des délais de résolution par priorité.

---

## 6. Sécurité et Authentification

- **OAuth Manus** : Authentification centralisée et sécurisée.
- **JWT Tokens** : Gestion des sessions utilisateur.
- **Contrôle d'Accès Basé sur les Rôles (RBAC)** : Permissions granulaires par rôle.
- **Logs d'Audit** : Enregistrement de toutes les actions importantes.
- **Chiffrement des Données Sensibles** : Données sensibles chiffrées en base de données.

---

## 7. Flux de Notifications

1. **Soumission d'Incident** → Notification à la DSI
2. **Attribution** → Notification au technicien
3. **Réassignation** → Notification au nouveau technicien
4. **Résolution** → Notification à l'utilisateur initial
5. **Validation** → Notification au technicien et à la DSI
6. **Commentaire** → Notification aux participants

---

## 8. Explications Détaillées

### Matériels vs Applicatifs

**Matériels (Hardware) :**
Problèmes liés à l'équipement physique de l'entreprise. Exemples :
- Téléphone cassé ou ne fonctionnant pas
- Ordinateur qui ne démarre pas
- Imprimante en panne
- Écran défectueux
- Clavier ou souris cassés

**Applicatifs (Software) :**
Problèmes liés aux logiciels, services ou applications. Exemples :
- Bug dans une application métier
- Problème de connexion réseau
- Accès refusé à un service
- Logiciel qui plante
- Problème de synchronisation

**Impact sur l'Application :**
- Formulaire avec champ "Type" (Hardware/Software)
- Catégories différentes selon le type
- Processus de résolution potentiellement différent
- Rapports séparés par type

---

## 9. Améliorations Proposées au-delà des Exigences

1. **Système de Commentaires** : Communication interne sur chaque incident.
2. **Pièces Jointes** : Upload de fichiers pour documenter les problèmes.
3. **Historique Complet** : Trace de toutes les modifications.
4. **Notifications en Temps Réel** : Alertes instantanées pour les changements importants.
5. **Dashboard Analytique** : Visualisation des KPI et tendances.
6. **Recherche Avancée** : Filtres et recherche par critères multiples.
7. **Escalade Automatique** : Escalade si pas de résolution dans le délai.
8. **Base de Connaissances** : FAQ pour l'auto-assistance (optionnel).
9. **Intégration Email** : Notifications par email pour les alertes.
10. **Export de Rapports** : Export en PDF/Excel des incidents et statistiques.

---

## 10. Dépendances Principales

### Frontend
```json
{
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "tailwindcss": "^4.0.0",
  "typescript": "^5.0.0",
  "@trpc/react-query": "^11.0.0",
  "wouter": "^3.0.0",
  "@radix-ui/react-*": "latest",
  "lucide-react": "^0.0.0",
  "sonner": "latest"
}
```

### Backend
```json
{
  "express": "^4.18.0",
  "@trpc/server": "^11.0.0",
  "drizzle-orm": "^0.28.0",
  "mysql2": "^3.0.0",
  "typescript": "^5.0.0",
  "zod": "^3.0.0"
}
```

---

## 11. Installation et Déploiement

Voir le fichier `INSTALLATION.md` pour les instructions détaillées d'installation et de déploiement.

---

## 12. Conclusion

Cette architecture offre une solution complète, scalable et sécurisée pour la gestion des incidents informatiques. Elle combine les meilleures pratiques modernes avec une expérience utilisateur intuitive et des indicateurs de performance détaillés.
