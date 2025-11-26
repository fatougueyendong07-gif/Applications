# Comparaison des champs "Logiciel" - GLPI vs Application actuelle

## 📋 Onglet "Informations principales"

| Champ GLPI | Statut | Champ actuel | Notes |
|------------|--------|--------------|-------|
| **Nom** | ✅ Présent | `name` | Identique |
| **Emplacement** | ✅ Présent | `location` | Identique |
| **Éditeur** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec boutons i, + |
| **Utilisateur** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec bouton i |
| **Commentaires** | ✅ Présent | `notes` | Déplacé dans onglet complémentaire |
| **Associable à un billet** | ❌ **MANQUANT** | - | ⚠️ Checkbox |
| **Technicien responsable** | ✅ Présent | `responsibleTechnicianId` | Identique |
| **Groupe en charge** | ✅ Présent | `groupId` | Identique |
| **Groupe** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec boutons i, + |
| **Photos** | ❌ **MANQUANT** | - | ⚠️ Section upload de fichiers |

---

## 📋 Onglet "Informations complémentaires"

| Champ GLPI | Statut | Champ actuel | Notes |
|------------|--------|--------------|-------|
| **Éditeur** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec boutons i, + |
| **Utilisateur** | ✅ Présent | `assignedToId` | Identique (mais nom différent) |
| **Commentaires** | ✅ Présent | `notes` | Identique |
| **Mise à niveau** | ❌ **MANQUANT** | - | ⚠️ Checkbox "depuis" avec dropdown |
| **Groupe en charge** | ✅ Présent | `groupId` | Identique |
| **Groupe** | ✅ Présent | `groupId` | Identique |
| **Photos** | ❌ **MANQUANT** | - | ⚠️ Section upload de fichiers |
| **Catégorie de logiciels** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec boutons i, + |

---

## 🔴 Champs manquants à ajouter

### 1. **Éditeur** (Publisher)
- **Où** : Onglet "Informations principales", colonne gauche
- **Type** : Select dropdown avec boutons i, +
- **Création rapide** : Oui (comme Fabricant)

### 2. **Utilisateur** (dans onglet principal)
- **Où** : Onglet "Informations principales", colonne gauche
- **Type** : Select dropdown avec bouton i
- **Note** : Différent de `assignedToId` dans l'onglet complémentaire

### 3. **Associable à un billet**
- **Où** : Onglet "Informations principales", colonne droite
- **Type** : Checkbox
- **Valeur par défaut** : Coché

### 4. **Groupe** (dans onglet principal)
- **Où** : Onglet "Informations principales", colonne droite
- **Type** : Select dropdown avec boutons i, +
- **Note** : Différent de "Groupe en charge"

### 5. **Photos** (section upload)
- **Où** : Onglet "Informations principales", colonne droite (en bas)
- **Type** : Section upload de fichiers
- **Limite** : 20 Mo max

### 6. **Mise à niveau**
- **Où** : Onglet "Informations complémentaires", colonne gauche
- **Type** : Checkbox "depuis" + Select dropdown
- **Fonctionnalité** : Permet de lier à une version précédente

### 7. **Catégorie de logiciels**
- **Où** : Onglet "Informations complémentaires", colonne droite
- **Type** : Select dropdown avec boutons i, +
- **Création rapide** : Oui

---

## 📝 Résumé

### ✅ Champs présents : 5/12 (42%)
- Nom, Emplacement, Technicien responsable, Groupe en charge, Commentaires

### ❌ Champs manquants : 7/12 (58%)
1. **Éditeur** (dans onglet principal)
2. **Utilisateur** (dans onglet principal)
3. **Associable à un billet** (checkbox)
4. **Groupe** (dans onglet principal)
5. **Photos** (section upload)
6. **Mise à niveau** (checkbox + dropdown)
7. **Catégorie de logiciels** (dropdown)

---

## 🎯 Actions à effectuer

1. ✅ Ajouter table `publishers` (Éditeurs) pour les logiciels
2. ✅ Ajouter table `softwareCategories` (Catégories de logiciels)
3. ✅ Ajouter champs dans schéma : `publisherId`, `softwareCategoryId`, `linkableToTicket`, `upgradeFromId`, `photos`
4. ✅ Modifier le formulaire pour afficher conditionnellement ces champs quand `activeType === "software"`
5. ✅ Ajouter section "Photos" avec upload
6. ✅ Créer migrations SQL





























