# Rôle du Technicien dans le Module "Actifs"

## 📋 Vue d'ensemble

Le module **"Actifs"** (IT Inventory) permet au Technicien de gérer l'inventaire informatique de l'organisation. C'est un outil essentiel pour :
- Consulter les équipements liés aux incidents
- Mettre à jour le statut des actifs pendant les interventions
- Créer et modifier des actifs lors d'installations ou de remplacements
- Suivre l'historique des incidents par actif

---

## 🎯 Permissions du Technicien

### ✅ Ce que le Technicien PEUT faire :

1. **Consulter tous les actifs**
   - Voir tous les types d'actifs (Ordinateurs, Moniteurs, Logiciels, Réseaux, etc.)
   - Filtrer par type, statut, utilisateur assigné
   - Rechercher par numéro, nom, modèle, numéro de série

2. **Créer de nouveaux actifs**
   - Ajouter des équipements lors d'installations
   - Enregistrer les informations techniques (fabricant, modèle, numéro de série, etc.)
   - Assigner un actif à un utilisateur

3. **Modifier les actifs existants**
   - Mettre à jour toutes les informations d'un actif
   - Changer le statut (En service, En panne, En maintenance, Retiré)
   - Modifier l'assignation à un utilisateur
   - Ajouter des notes et commentaires

4. **Mettre à jour le statut des actifs**
   - Marquer un actif comme "En panne" après diagnostic
   - Passer à "En maintenance" pendant l'intervention
   - Remettre "En service" après réparation
   - Marquer comme "Retiré" si l'équipement est obsolète

5. **Consulter l'historique des incidents**
   - Voir tous les incidents liés à un actif spécifique
   - Comprendre le contexte et l'historique des problèmes

6. **Créer des entités associées (Quick Create)**
   - Créer des Fabricants, Réseaux, Sources de mise à jour
   - Créer des Modèles, Groupes, Statuts
   - Créer des Éditeurs et Catégories de logiciels

### ❌ Ce que le Technicien NE PEUT PAS faire :

1. **Supprimer des actifs** (réservé au DSI/Admin)
2. **Modifier les configurations système** (réservé au DSI/Admin)
3. **Accéder aux statistiques avancées** (réservé au DSI/Admin)

---

## 📦 Types d'actifs gérés

Le Technicien peut gérer **14 types d'actifs** différents :

1. **Ordinateurs** (`computer`)
   - Informations : Fabricant, Modèle, Numéro de série, Statut, Localisation, Utilisateur assigné, Garantie
   - Champs spécifiques : Type d'ordinateur, Emplacement

2. **Moniteurs** (`monitor`)
   - Champs spécifiques : Type de moniteur, Taille, Type de gestion, Ports

3. **Logiciel** (`software`)
   - Champs spécifiques : Éditeur, Utilisateur, Associable à un billet, Groupe, Photos, Mise à niveau, Catégorie de logiciels

4. **Dispositifs réseau** (`network`)
   - Champs spécifiques : Type d'équipement, Identifiants SNMP, Réseau, UUID, Mémoire

5. **Périphériques** (`peripheral`)
   - Champs spécifiques : Type de périphérique, Type de gestion, UUID, Marque

6. **Imprimantes** (`printer`)
   - Champs spécifiques : Type d'imprimante, Compteur de pages, Ports (série, parallèle, USB, Ethernet, Wi-Fi), Type de gestion, Mémoire

7. **Cartouches** (`cartridge`)
   - Champs spécifiques : Type de cartouche, Référence, Seuil d'alerte, Objectif boursier

8. **Consommables** (`consumable`)
   - Champs spécifiques : Type consommable, Référence, Seuil d'alerte, Objectif boursier

9. **Téléphones** (`phone`)
   - Champs spécifiques : Type de téléphone, Type de gestion, UUID, Marque, Nombre de lignes, Ports (casque, Conférencier)

10. **Rayonnages** (`rack`)
    - Champs spécifiques : Type de rayonnage, Salle serveur, Position dans la salle, Nombre d'unités, Hauteur, Largeur, Profondeur, Orientation de la porte, Puissance max, Puissance mesurée, Poids max, Couleur de fond

11. **Enceintes** (`enclosure`)
    - Champs spécifiques : Alimentations

12. **PDU** (`pdu`)
    - Champs spécifiques : Type de PDU

13. **Dispositifs passifs** (`passive`)
    - Champs spécifiques : Type de dispositif passif

---

## 🔄 Workflow typique du Technicien

### Scénario 1 : Intervention sur un incident lié à un actif

1. **Le Technicien reçoit un incident** dans "Mes Tâches"
2. **L'incident est lié à un actif** (ex: Ordinateur XYZ)
3. **Le Technicien consulte l'actif** dans le module "Actifs"
   - Voir les spécifications techniques
   - Consulter l'historique des incidents précédents
   - Vérifier la garantie et le statut
4. **Pendant l'intervention** :
   - Mettre à jour le statut de l'actif : "En panne" → "En maintenance"
5. **Après la réparation** :
   - Mettre à jour le statut : "En maintenance" → "En service"
   - Ajouter des notes sur l'intervention dans l'actif
   - Résoudre l'incident

### Scénario 2 : Installation d'un nouvel équipement

1. **Le Technicien installe un nouvel ordinateur**
2. **Création de l'actif** dans "Actifs" → "Ordinateurs" → "+ Ajouter"
3. **Remplir les informations** :
   - Numéro d'actif (généré automatiquement ou manuel)
   - Nom (ex: "PC Bureau 101")
   - Fabricant, Modèle, Numéro de série
   - Statut : "En service"
   - Localisation : "Bureau 101"
   - Utilisateur assigné : Sélectionner l'utilisateur
   - Date d'achat, Date de garantie
4. **Sauvegarder** l'actif

### Scénario 3 : Remplacement d'un équipement en panne

1. **Le Technicien identifie un équipement en panne**
2. **Mettre à jour le statut** : "En service" → "En panne"
3. **Créer un nouvel actif** pour le remplacement
4. **Assigner le nouvel actif** à l'utilisateur
5. **Marquer l'ancien actif** comme "Retiré"

### Scénario 4 : Maintenance préventive

1. **Le Technicien planifie une maintenance**
2. **Consulter les actifs** nécessitant une maintenance
3. **Mettre à jour le statut** : "En service" → "En maintenance"
4. **Effectuer la maintenance**
5. **Remettre en service** : "En maintenance" → "En service"

---

## 📊 Interface du Module "Actifs" pour le Technicien

### 1. **Vue d'ensemble (Tableau de bord)**
   - Statistiques globales :
     - Total Actifs
     - En Service
     - En Panne
     - En Maintenance
     - Retirés

### 2. **Liste des actifs par type**
   - Tableau avec colonnes :
     - Numéro
     - Nom
     - Type
     - Modèle
     - Statut
     - Localisation
     - Utilisateur Assigné
     - Garantie
     - Actions (Voir, Modifier, Changer statut)

### 3. **Filtres et recherche**
   - Recherche par : Numéro, Nom, Modèle, Numéro de série
   - Filtre par : Statut (En service, En panne, En maintenance, Retiré)

### 4. **Formulaire de création/édition**
   - **Onglet "Informations principales"** :
     - Nom, Type, Fabricant, Modèle, Numéro de série
     - Statut, Localisation, Utilisateur assigné
     - Dates (Achat, Garantie)
     - Champs spécifiques selon le type d'actif
   
   - **Onglet "Informations complémentaires"** :
     - Notes et commentaires
     - Champs techniques spécifiques (Ports, UUID, Mémoire, etc.)

### 5. **Quick Create (Création rapide)**
   - Boutons "+" à côté des champs pour créer rapidement :
     - Fabricant
     - Réseau
     - Source de mise à jour
     - Modèle
     - Groupe
     - Statut (désactivé)
     - Éditeur
     - Catégorie de logiciels

---

## 🔗 Intégration avec les Incidents

### Lien Actif ↔ Incident

1. **Lors de la création d'un incident** :
   - L'utilisateur peut associer un actif à son incident
   - Le Technicien voit l'actif lié dans les détails de l'incident

2. **Dans les détails d'un actif** :
   - Le Technicien peut consulter tous les incidents liés à cet actif
   - Voir l'historique complet des problèmes

3. **Mise à jour du statut** :
   - Quand un actif est marqué "En panne", cela peut déclencher un incident
   - Le statut de l'actif reflète son état réel

---

## 💡 Cas d'usage pratiques

### ✅ Quand utiliser le module "Actifs" :

1. **Avant une intervention** :
   - Consulter les spécifications de l'équipement
   - Vérifier la garantie
   - Voir l'historique des problèmes précédents

2. **Pendant une intervention** :
   - Mettre à jour le statut en temps réel
   - Ajouter des notes sur les actions effectuées

3. **Après une intervention** :
   - Documenter les modifications apportées
   - Mettre à jour les informations techniques si nécessaire

4. **Installation de nouveaux équipements** :
   - Enregistrer les nouveaux actifs dans l'inventaire
   - Assigner les équipements aux utilisateurs

5. **Gestion du stock** :
   - Suivre les cartouches et consommables
   - Gérer les seuils d'alerte

---

## 🎓 Bonnes pratiques

1. **Toujours mettre à jour le statut** après une intervention
2. **Documenter les modifications** dans les notes de l'actif
3. **Vérifier l'historique** avant de commencer une intervention
4. **Créer les actifs manquants** lors d'installations
5. **Associer les incidents aux actifs** pour un suivi optimal

---

## 📝 Résumé

Le module "Actifs" permet au Technicien de :
- ✅ **Gérer l'inventaire informatique** de manière autonome
- ✅ **Suivre l'état des équipements** en temps réel
- ✅ **Documenter les interventions** sur les actifs
- ✅ **Créer et modifier les actifs** selon les besoins opérationnels
- ✅ **Consulter l'historique** pour mieux comprendre les problèmes récurrents

C'est un outil essentiel pour un suivi efficace des équipements et une résolution optimale des incidents.





























