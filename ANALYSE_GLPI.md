# Analyse Complète : Comparaison avec GLPI

## 📊 État Actuel de l'Application

### ✅ **Ce qui est DÉJÀ implémenté**

#### 1. **Workflow de base des incidents**
- ✅ Création d'incidents (User)
- ✅ Assignation d'incidents (DSI → Technicien)
- ✅ Résolution d'incidents (Technicien)
- ✅ Validation d'incidents (User)
- ✅ Statuts : `open`, `assigned`, `in_progress`, `planned`, `pending`, `resolved`, `validated`, `closed`
- ✅ Priorités : `low`, `medium`, `high`, `critical`
- ✅ Types : `hardware`, `software`

#### 2. **Gestion des actifs (Parc/Assets)**
- ✅ Table `assets` dans la base de données
- ✅ CRUD complet (création, lecture, mise à jour, suppression)
- ✅ Liaison incidents-actifs (`assetId` dans `incidents`)
- ✅ Interface de gestion pour DSI et Technicien
- ✅ Historique des incidents par actif

#### 3. **FAQ**
- ✅ Table `faqArticles` dans la base de données
- ✅ CRUD complet
- ✅ Interface avec onglets "Recherche", "Parcourir", "Gérer"
- ✅ Catégories et tags
- ✅ Compteur de vues

#### 4. **Problèmes (Problems)**
- ✅ Table `problems` dans la base de données
- ✅ Table `problemIncidents` pour la liaison
- ✅ CRUD complet
- ✅ Interface de gestion
- ✅ Affichage des incidents liés dans la vue détaillée d'un problème
- ⚠️ **MANQUE** : Liaison depuis la page de détails d'un incident
- ⚠️ **MANQUE** : Résolution automatique des incidents quand le problème est résolu

#### 5. **Changements (Changes)**
- ✅ Table `changes` dans la base de données
- ✅ CRUD complet
- ✅ Interface de gestion
- ⚠️ **MANQUE** : Workflow d'approbation complet
- ⚠️ **MANQUE** : Liaison avec les incidents affectés

#### 6. **Backend pour commentaires**
- ✅ Table `comments` dans la base de données
- ✅ Routes tRPC (`comments.add`, `comments.list`)
- ✅ Support des commentaires internes (`isInternal`)
- ❌ **MANQUE** : Interface frontend dans `IncidentDetails.tsx`

#### 7. **Backend pour audit logs**
- ✅ Table `auditLogs` dans la base de données
- ✅ Fonction `createAuditLog` utilisée dans plusieurs endroits
- ❌ **MANQUE** : Interface frontend pour afficher l'historique/timeline

---

## ❌ **Ce qui MANQUE (essentiel selon GLPI)**

### 🔴 **PRIORITÉ 1 : Fonctionnalités critiques manquantes**

#### 1. **Commentaires sur les incidents** ⚠️ **PARTIELLEMENT IMPLÉMENTÉ**
**État actuel :**
- ✅ Backend complet (table, routes tRPC)
- ❌ **Interface frontend manquante** dans `IncidentDetails.tsx`

**Ce qui manque :**
- Section "Commentaires" dans la page de détails d'un incident
- Formulaire pour ajouter un commentaire
- Liste des commentaires avec auteur, date, contenu
- Indicateur pour les commentaires internes (visible uniquement par DSI/Technicien)
- Possibilité de marquer un commentaire comme interne

**Impact :** Les utilisateurs ne peuvent pas communiquer sur les incidents.

---

#### 2. **Pièces jointes aux incidents** ❌ **COMPLÈTEMENT MANQUANT**
**État actuel :**
- ❌ Pas de table pour les pièces jointes
- ❌ Pas de routes tRPC
- ❌ Pas d'interface frontend
- ❌ Pas de stockage de fichiers

**Ce qui manque :**
- Table `incidentAttachments` avec :
  - `id`, `incidentId`, `fileName`, `filePath`, `fileSize`, `mimeType`, `uploadedById`, `uploadedAt`
- Routes tRPC :
  - `attachments.upload` (upload de fichier)
  - `attachments.list` (liste des pièces jointes d'un incident)
  - `attachments.delete` (suppression)
- Interface frontend :
  - Section "Pièces jointes" dans `IncidentDetails.tsx`
  - Bouton "Ajouter un fichier" dans `SubmitIncident.tsx` et `IncidentDetails.tsx`
  - Liste des fichiers avec possibilité de télécharger/supprimer
  - Prévisualisation d'images
- Système de stockage de fichiers (local ou cloud)

**Impact :** Les utilisateurs ne peuvent pas joindre des captures d'écran, fichiers d'erreur, etc.

---

#### 3. **Historique détaillé des actions** ⚠️ **PARTIELLEMENT IMPLÉMENTÉ**
**État actuel :**
- ✅ Table `auditLogs` existe
- ✅ Fonction `createAuditLog` utilisée pour certaines actions
- ❌ **Interface frontend manquante**

**Ce qui manque :**
- Section "Historique" ou "Timeline" dans `IncidentDetails.tsx`
- Affichage chronologique de toutes les actions :
  - Création de l'incident
  - Assignation (qui, quand, à qui)
  - Changements de statut
  - Ajout de commentaires
  - Ajout de pièces jointes
  - Résolution
  - Validation
  - Clôture
- Format lisible avec icônes, dates, utilisateurs
- Filtres (par type d'action, par utilisateur)

**Impact :** Impossible de suivre l'évolution d'un incident.

---

#### 4. **Liaison incidents-problèmes (depuis l'incident)** ⚠️ **PARTIELLEMENT IMPLÉMENTÉ**
**État actuel :**
- ✅ Backend complet (table `problemIncidents`, routes tRPC)
- ✅ Interface dans `Problems.tsx` (voir les incidents liés)
- ❌ **Interface manquante dans `IncidentDetails.tsx`**

**Ce qui manque :**
- Section "Problème associé" dans `IncidentDetails.tsx`
- Afficher le problème auquel l'incident est lié (si lié)
- Bouton "Lier à un problème" (pour DSI/Technicien)
- Bouton "Délier du problème" (pour DSI/Technicien)
- Badge indiquant que l'incident fait partie d'un problème plus large
- Lien vers la page du problème

**Impact :** Les utilisateurs ne voient pas qu'un incident fait partie d'un problème plus large.

---

#### 5. **Résolution automatique des incidents** ❌ **COMPLÈTEMENT MANQUANT**
**État actuel :**
- ❌ Pas de logique automatique

**Ce qui manque :**
- Dans `problems.update` (quand le statut passe à `resolved` ou `closed`) :
  - Récupérer tous les incidents liés au problème
  - Mettre leur statut à `resolved`
  - Ajouter un commentaire automatique : "Résolu automatiquement via le problème : [titre du problème]"
  - Envoyer une notification aux utilisateurs concernés

**Impact :** Les incidents liés à un problème résolu ne sont pas automatiquement résolus.

---

#### 6. **Notifications (email)** ❌ **COMPLÈTEMENT MANQUANT**
**État actuel :**
- ✅ Système de notification existe (`server/_core/notification.ts`) mais n'est pas utilisé pour les incidents
- ❌ Pas d'envoi d'emails pour les incidents

**Ce qui manque :**
- Configuration SMTP (variables d'environnement)
- Fonction d'envoi d'email :
  - Quand un incident est créé → Email au DSI
  - Quand un incident est assigné → Email au technicien ET à l'utilisateur
  - Quand un commentaire est ajouté → Email aux parties concernées
  - Quand un incident est résolu → Email à l'utilisateur
  - Quand un incident est validé → Email au technicien
- Templates d'emails (HTML)
- Préférences utilisateur (activer/désactiver les notifications)

**Impact :** Les utilisateurs ne sont pas informés des mises à jour de leurs incidents.

---

#### 7. **SLA et alertes** ❌ **COMPLÈTEMENT MANQUANT**
**État actuel :**
- ❌ Pas de table pour les SLA
- ❌ Pas de configuration
- ❌ Pas d'alertes

**Ce qui manque :**
- Table `slaConfig` avec :
  - `priority` (low, medium, high, critical)
  - `targetResolutionHours` (délai cible en heures)
  - `warningThreshold` (seuil d'alerte, ex: 80% du délai)
- Calcul du temps restant pour chaque incident
- Affichage dans l'interface :
  - Badge "Délai SLA : 2h" sur les incidents
  - Compte à rebours visuel
  - Barre de progression (vert → jaune → rouge)
- Alertes automatiques :
  - Quand le délai approche (ex: 15 min avant la fin)
  - Quand le délai est dépassé
- Notifications au technicien et au DSI si délai dépassé
- Statistiques SLA dans le dashboard DSI (taux de respect des SLA)

**Impact :** Impossible de suivre les délais de résolution et d'alerter en cas de retard.

---

### 🟡 **PRIORITÉ 2 : Fonctionnalités importantes**

#### 8. **Recherche avancée** ⚠️ **PARTIELLEMENT IMPLÉMENTÉ**
**État actuel :**
- ✅ Recherche basique dans certaines pages
- ❌ Recherche globale manquante
- ❌ Filtres avancés limités

**Ce qui manque :**
- Recherche globale (tous les modules)
- Filtres avancés :
  - Par date (création, résolution)
  - Par utilisateur (créateur, assigné)
  - Par actif
  - Par problème
  - Par catégorie
  - Combinaison de plusieurs filtres
- Sauvegarde de recherches favorites

---

#### 9. **Export de données** ⚠️ **PARTIELLEMENT IMPLÉMENTÉ**
**État actuel :**
- ✅ Fonction `exportUtils.ts` existe
- ❌ Pas d'interface pour exporter

**Ce qui manque :**
- Bouton "Exporter" dans les listes d'incidents
- Formats : CSV, Excel, PDF
- Filtres appliqués à l'export
- Export de rapports (statistiques, KPIs)

---

#### 10. **Templates de résolution** ❌ **COMPLÈTEMENT MANQUANT**
**Ce qui manque :**
- Table `resolutionTemplates`
- Interface pour créer/gérer des templates
- Utilisation par les techniciens pour résoudre rapidement des incidents récurrents

---

#### 11. **Satisfaction client** ❌ **COMPLÈTEMENT MANQUANT**
**Ce qui manque :**
- Table `satisfactionSurveys`
- Envoi automatique d'un formulaire de satisfaction après validation
- Échelle de notation (1-5 étoiles)
- Commentaire optionnel
- Statistiques de satisfaction dans le dashboard DSI

---

### 🟢 **PRIORITÉ 3 : Améliorations**

#### 12. **Vue Kanban pour techniciens** ❌ **COMPLÈTEMENT MANQUANT**
- Colonnes par statut (Assigné, En cours, Résolu, etc.)
- Glisser-déposer pour changer le statut
- Vue plus visuelle et intuitive

---

#### 13. **Suivi du temps** ❌ **COMPLÈTEMENT MANQUANT**
- Table `timeEntries`
- Enregistrement du temps passé sur chaque incident
- Rapport de temps par technicien
- Facturation (si nécessaire)

---

#### 14. **Notifications push (en temps réel)** ❌ **COMPLÈTEMENT MANQUANT**
- WebSockets ou Server-Sent Events
- Notifications en temps réel dans l'interface
- Badge de notification non lue

---

#### 15. **Intégrations** ❌ **COMPLÈTEMENT MANQUANT**
- API REST pour intégrations externes
- Webhooks pour événements (création, résolution, etc.)
- Import de données depuis d'autres systèmes

---

## 📋 **Résumé des Manques Essentiels**

### **Backend manquant :**
1. ❌ Table `incidentAttachments` + routes tRPC
2. ❌ Table `slaConfig` + logique de calcul
3. ❌ Fonction d'envoi d'emails pour incidents
4. ❌ Logique de résolution automatique dans `problems.update`
5. ❌ Table `satisfactionSurveys`
6. ❌ Table `resolutionTemplates`

### **Frontend manquant :**
1. ❌ Section "Commentaires" dans `IncidentDetails.tsx`
2. ❌ Section "Pièces jointes" dans `IncidentDetails.tsx` et `SubmitIncident.tsx`
3. ❌ Section "Historique/Timeline" dans `IncidentDetails.tsx`
4. ❌ Section "Problème associé" dans `IncidentDetails.tsx`
5. ❌ Affichage SLA (délai, compte à rebours, alertes) dans toutes les pages d'incidents
6. ❌ Configuration SLA dans le dashboard DSI
7. ❌ Notifications visuelles (badges, popups)
8. ❌ Formulaire de satisfaction après validation

---

## 🎯 **Recommandations d'Implémentation**

### **Phase 1 (Critique - À faire en premier) :**
1. **Commentaires** (Backend existe, ajouter frontend)
2. **Pièces jointes** (Complètement nouveau)
3. **Historique** (Backend existe, ajouter frontend)
4. **Liaison incidents-problèmes** (Backend existe, ajouter frontend dans IncidentDetails)
5. **Résolution automatique** (Logique simple à ajouter)

### **Phase 2 (Important) :**
6. **Notifications email** (Configuration SMTP + templates)
7. **SLA et alertes** (Table + calculs + affichage)

### **Phase 3 (Améliorations) :**
8. Recherche avancée
9. Export de données
10. Satisfaction client
11. Templates de résolution

---

## 📝 **Notes**

- Les fonctionnalités marquées ⚠️ **PARTIELLEMENT IMPLÉMENTÉ** ont le backend mais manquent l'interface frontend
- Les fonctionnalités marquées ❌ **COMPLÈTEMENT MANQUANT** nécessitent un travail complet (backend + frontend)
- L'ordre de priorité est basé sur l'importance pour le workflow de base et la comparaison avec GLPI































