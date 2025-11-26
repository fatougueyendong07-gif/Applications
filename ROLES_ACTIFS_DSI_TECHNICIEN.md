# Rôles du Module "Actifs" : DSI vs Technicien

**Date :** Décembre 2024

---

## 📋 **VUE D'ENSEMBLE**

Le module **"Actifs"** (Parc Informatique) est accessible à la fois au **DSI** et au **Technicien**, mais avec des **permissions et responsabilités différentes**.

---

## 🔍 **COMPARAISON DES RÔLES**

| Fonctionnalité | DSI | Technicien |
|----------------|-----|------------|
| **Voir tous les actifs** | ✅ Oui | ✅ Oui |
| **Créer des actifs** | ✅ Oui | ✅ Oui |
| **Modifier des actifs** | ✅ Oui | ✅ Oui |
| **Supprimer des actifs** | ✅ Oui | ⚠️ Limité |
| **Changer le statut** | ✅ Oui | ✅ Oui |
| **Voir l'historique des incidents par actif** | ✅ Oui | ✅ Oui |
| **Assigner des actifs aux utilisateurs** | ✅ Oui | ✅ Oui |
| **Gérer le parc complet** | ✅ Oui | ⚠️ Partiel |

---

## 👨‍💼 **RÔLE DU DSI DANS "ACTIFS"**

### **Responsabilités Principales :**

1. **Gestion Complète du Parc Informatique**
   - ✅ **Créer** tous les types d'actifs (Ordinateurs, Moniteurs, Logiciels, etc.)
   - ✅ **Modifier** n'importe quel actif
   - ✅ **Supprimer** des actifs (retrait du parc)
   - ✅ **Inventorier** tous les équipements de l'organisation

2. **Planification et Stratégie**
   - ✅ **Assigner** des actifs aux utilisateurs
   - ✅ **Gérer** les garanties et dates d'achat
   - ✅ **Suivre** les actifs en panne, en maintenance, retirés
   - ✅ **Planifier** les remplacements et mises à jour

3. **Supervision**
   - ✅ **Voir** tous les actifs de l'organisation
   - ✅ **Analyser** l'historique des incidents par actif
   - ✅ **Identifier** les actifs problématiques (fréquence de pannes)
   - ✅ **Prendre des décisions** sur le retrait ou la maintenance

4. **Gestion des Statuts**
   - ✅ Changer le statut de n'importe quel actif :
     - **En service** → Actif fonctionnel
     - **En panne** → Actif défectueux
     - **En maintenance** → Actif en réparation
     - **Retiré** → Actif retiré du parc

### **Exemples d'Actions DSI :**

```
✅ Créer un nouvel ordinateur pour un nouveau collaborateur
✅ Assigner un ordinateur à un utilisateur
✅ Marquer un ordinateur comme "En panne" après diagnostic
✅ Retirer un ordinateur obsolète du parc
✅ Voir tous les incidents liés à un actif spécifique
✅ Analyser quels actifs causent le plus de problèmes
```

---

## 🔧 **RÔLE DU TECHNICIEN DANS "ACTIFS"**

### **Responsabilités Principales :**

1. **Gestion Opérationnelle**
   - ✅ **Créer** des actifs (quand il installe de nouveaux équipements)
   - ✅ **Modifier** des actifs (mise à jour des informations)
   - ✅ **Changer le statut** des actifs (après intervention)
   - ✅ **Enregistrer** les actifs qu'il répare ou installe

2. **Maintenance et Réparation**
   - ✅ **Marquer** un actif comme "En maintenance" pendant la réparation
   - ✅ **Marquer** un actif comme "En service" après réparation
   - ✅ **Marquer** un actif comme "En panne" si irréparable
   - ✅ **Documenter** les interventions sur les actifs

3. **Consultation**
   - ✅ **Voir** tous les actifs (pour savoir ce qui existe)
   - ✅ **Voir** l'historique des incidents par actif
   - ✅ **Identifier** les actifs qui nécessitent une intervention

4. **Support Utilisateur**
   - ✅ **Assigner** des actifs aux utilisateurs (après installation)
   - ✅ **Mettre à jour** les informations d'un actif (après modification)

### **Exemples d'Actions Technicien :**

```
✅ Créer un nouvel ordinateur après installation
✅ Marquer un ordinateur comme "En maintenance" pendant la réparation
✅ Marquer un ordinateur comme "En service" après réparation réussie
✅ Assigner un ordinateur à un utilisateur après installation
✅ Voir l'historique des incidents d'un ordinateur pour comprendre les problèmes récurrents
✅ Mettre à jour les informations d'un actif (numéro de série, modèle, etc.)
```

---

## 🔐 **PERMISSIONS TECHNIQUES (Backend)**

### **DSI :**

```typescript
// DSI peut :
- ✅ Voir tous les actifs (listAssets)
- ✅ Créer des actifs (createAsset)
- ✅ Modifier des actifs (updateAsset)
- ✅ Supprimer des actifs (deleteAsset)
- ✅ Changer le statut (updateAssetStatus)
- ✅ Voir l'historique des incidents (getAssetIncidents)
```

### **Technicien :**

```typescript
// Technicien peut :
- ✅ Voir tous les actifs (listAssets)
- ✅ Créer des actifs (createAsset)
- ✅ Modifier des actifs (updateAsset)
- ⚠️ Supprimer des actifs (limité - généralement pas recommandé)
- ✅ Changer le statut (updateAssetStatus)
- ✅ Voir l'historique des incidents (getAssetIncidents)
```

---

## 📊 **DIFFÉRENCES CLÉS**

### **1. Vision Stratégique vs Opérationnelle**

| Aspect | DSI | Technicien |
|--------|-----|------------|
| **Vision** | Stratégique (parc complet) | Opérationnelle (actifs spécifiques) |
| **Focus** | Planification, budget, remplacement | Réparation, maintenance, installation |
| **Décisions** | Retrait, remplacement, stratégie | Statut, réparation, documentation |

### **2. Responsabilités**

| Responsabilité | DSI | Technicien |
|----------------|-----|------------|
| **Créer le parc** | ✅ Principal | ✅ Secondaire (après installation) |
| **Gérer les garanties** | ✅ Oui | ⚠️ Consultation |
| **Retirer des actifs** | ✅ Oui | ❌ Non (sauf autorisation) |
| **Changer le statut** | ✅ Oui | ✅ Oui (après intervention) |
| **Assigner aux utilisateurs** | ✅ Oui | ✅ Oui (après installation) |

### **3. Utilisation Typique**

**DSI utilise "Actifs" pour :**
- 📊 **Inventorier** tous les équipements
- 📈 **Analyser** les statistiques du parc
- 💰 **Gérer** les budgets et achats
- 🔄 **Planifier** les remplacements
- 📋 **Superviser** l'état général du parc

**Technicien utilise "Actifs" pour :**
- 🔧 **Enregistrer** les équipements qu'il installe
- 🛠️ **Documenter** ses interventions
- 📝 **Mettre à jour** les statuts après réparation
- 🔍 **Consulter** l'historique pour diagnostiquer
- 👤 **Assigner** des actifs après installation

---

## 🎯 **EXEMPLES CONCRETS**

### **Scénario 1 : Nouvel Ordinateur**

**DSI :**
1. Crée l'actif "PC Bureau 201" dans le système
2. Renseigne toutes les informations (fabricant, modèle, garantie, etc.)
3. Assigne l'actif à l'utilisateur "Jean Dupont"
4. Marque le statut comme "En service"

**Technicien :**
1. Installe physiquement l'ordinateur
2. Vérifie que l'actif existe dans le système
3. Met à jour les informations si nécessaire (numéro de série, etc.)
4. Confirme que l'actif est bien assigné à l'utilisateur

---

### **Scénario 2 : Ordinateur en Panne**

**Technicien :**
1. Reçoit un incident : "Ordinateur ne démarre plus"
2. Va voir l'actif dans "Actifs" → "Ordinateurs"
3. Marque le statut comme "En panne"
4. Intervient pour réparer
5. Après réparation, marque le statut comme "En service"

**DSI :**
1. Voit dans les statistiques qu'un ordinateur est "En panne"
2. Consulte l'historique des incidents de cet actif
3. Décide si l'actif doit être remplacé ou réparé
4. Si irréparable, marque comme "Retiré" et planifie le remplacement

---

### **Scénario 3 : Maintenance Préventive**

**Technicien :**
1. Effectue une maintenance préventive sur un ordinateur
2. Marque le statut comme "En maintenance"
3. Effectue la maintenance (nettoyage, mise à jour, etc.)
4. Marque le statut comme "En service" après maintenance

**DSI :**
1. Voit dans les statistiques les actifs "En maintenance"
2. Planifie les maintenances préventives
3. Suit les coûts de maintenance

---

## ✅ **RÉSUMÉ**

### **DSI :**
- 🎯 **Rôle** : Gestionnaire du parc informatique
- 📊 **Responsabilité** : Vision globale, stratégie, planification
- ✅ **Peut** : Tout faire (créer, modifier, supprimer, assigner, retirer)
- 🎯 **Focus** : Parc complet, statistiques, décisions stratégiques

### **Technicien :**
- 🎯 **Rôle** : Opérateur du parc informatique
- 🔧 **Responsabilité** : Installation, réparation, maintenance
- ✅ **Peut** : Créer, modifier, changer le statut, assigner
- 🎯 **Focus** : Actifs spécifiques, interventions, documentation

---

## 🔄 **WORKFLOW TYPIQUE**

```
1. DSI crée l'actif dans le système
   ↓
2. Technicien installe physiquement l'équipement
   ↓
3. Technicien met à jour les informations si nécessaire
   ↓
4. Technicien assigne l'actif à l'utilisateur
   ↓
5. Si problème → Technicien change le statut
   ↓
6. DSI supervise et prend des décisions stratégiques
```

---

## 📝 **NOTES IMPORTANTES**

1. **Les deux rôles peuvent créer et modifier des actifs** : C'est normal car :
   - Le DSI crée les actifs lors de l'inventaire initial
   - Le Technicien crée les actifs lors de l'installation de nouveaux équipements

2. **La différence principale** est dans la **vision** :
   - **DSI** : Vision stratégique et globale
   - **Technicien** : Vision opérationnelle et spécifique

3. **Les deux rôles sont complémentaires** :
   - Le DSI planifie et supervise
   - Le Technicien exécute et documente

---

**Dernière mise à jour :** Décembre 2024





























