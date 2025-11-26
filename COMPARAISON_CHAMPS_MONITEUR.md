# Comparaison des champs "Moniteur" - GLPI vs Application actuelle

## 📋 Onglet "Informations principales"

| Champ GLPI | Statut | Champ actuel | Notes |
|------------|--------|--------------|-------|
| **Nom** | ✅ Présent | `name` | Identique |
| **Emplacement** | ✅ Présent | `location` | Identique (avec datalist) |
| **Technicien responsable** | ✅ Présent | `responsibleTechnicianId` | Identique |
| **Groupe en charge** | ✅ Présent | `groupId` | Identique |
| **Numéro de nom d'utilisateur alternatif** | ✅ Présent | `alternativeUsername` | Identique |
| **Nom d'utilisateur alternatif** | ✅ Présent | `alternativeUsername` (dans onglet complémentaire) | Déplacé dans l'onglet complémentaire |
| **Statut** | ✅ Présent | `status` | Identique |
| **Type de moniteur** | ❌ **MANQUANT** | `computerType` (Type d'ordinateur) | ⚠️ Le champ actuel est "Type d'ordinateur" au lieu de "Type de moniteur" |
| **Fabricant** | ✅ Présent | `manufacturer` | Identique |
| **Modèle** | ✅ Présent | `model` | Identique |
| **Numéro de série** | ✅ Présent | `serialNumber` | Identique |
| **Numéro d'inventaire** | ✅ Présent | `assetNumber` | Identique (dans onglet complémentaire) |

---

## 📋 Onglet "Informations complémentaires"

| Champ GLPI | Statut | Champ actuel | Notes |
|------------|--------|--------------|-------|
| **Utilisateur** | ✅ Présent | `assignedToId` | Identique |
| **Taille** | ❌ **MANQUANT** | - | ⚠️ Champ numérique pour la taille du moniteur (ex: 24", 27") |
| **UUID** | ✅ Présent | `uuid` | Identique |
| **Source de mise à jour** | ✅ Présent | `updateSource` | Identique |
| **Type de gestion** | ❌ **MANQUANT** | - | ⚠️ Dropdown avec options (ex: "Gestion d'unité") |
| **Groupe** | ✅ Présent | `groupId` | Identique |
| **Commentaires** | ✅ Présent | `notes` | Identique |
| **Ports** | ❌ **MANQUANT** | - | ⚠️ Section avec checkboxes pour : Microphone, Intervenants, Sous-D, BNC, DVI, Pivoter, HDMI, DisplayPort |

---

## 🔴 Champs manquants à ajouter

### 1. **Type de moniteur** (au lieu de "Type d'ordinateur")
- **Où** : Onglet "Informations principales", colonne droite
- **Type** : Input avec datalist (comme "Type d'ordinateur" actuellement)
- **Options suggérées** : LCD, LED, OLED, CRT, etc.

### 2. **Taille**
- **Où** : Onglet "Informations complémentaires", colonne droite
- **Type** : Input numérique (avec décimales, ex: 24.0, 27.0)
- **Format** : Pouces (inches)

### 3. **Type de gestion**
- **Où** : Onglet "Informations complémentaires", colonne gauche
- **Type** : Select dropdown
- **Options** : "Gestion d'unité", "Gestion globale", etc.

### 4. **Ports** (Section complète)
- **Où** : Onglet "Informations complémentaires", en bas
- **Type** : Section avec checkboxes
- **Ports à inclure** :
  - Microphone
  - Intervenants (Speakers)
  - Sous-D
  - BNC
  - DVI
  - Pivoter (Pivot)
  - HDMI
  - DisplayPort

---

## 📝 Résumé

### ✅ Champs présents : 11/15 (73%)
- Nom, Emplacement, Technicien responsable, Groupe en charge, Numéro de nom d'utilisateur alternatif, Statut, Fabricant, Modèle, Numéro de série, Utilisateur, UUID, Source de mise à jour, Groupe, Commentaires

### ❌ Champs manquants : 4/15 (27%)
1. **Type de moniteur** (remplacer "Type d'ordinateur")
2. **Taille** (champ numérique)
3. **Type de gestion** (dropdown)
4. **Ports** (section avec checkboxes)

---

## 🎯 Actions à effectuer

1. ✅ Remplacer "Type d'ordinateur" par "Type de moniteur" quand `activeType === "monitor"`
2. ✅ Ajouter le champ "Taille" (numérique avec décimales)
3. ✅ Ajouter le champ "Type de gestion" (dropdown)
4. ✅ Ajouter la section "Ports" avec checkboxes





























