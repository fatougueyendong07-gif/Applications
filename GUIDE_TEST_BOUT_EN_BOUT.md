# Guide de Test de Bout en Bout - Exemple Complet

## 🎯 Objectif

Tester le workflow complet de l'application de gestion d'incidents, de la création d'un incident jusqu'à sa clôture, en incluant toutes les fonctionnalités.

---

## 📋 Prérequis

Avant de commencer, assurez-vous d'avoir :

1. ✅ **3 comptes utilisateurs créés** :
   - **User** : `user@test.com` (rôle: `user`)
   - **DSI** : `dsi@test.com` (rôle: `dsi`)
   - **Technicien** : `technician@test.com` (rôle: `technician`)

2. ✅ **Serveur backend et frontend démarrés**

3. ✅ **Base de données configurée** avec toutes les migrations appliquées

4. ✅ **Au moins un actif créé** (pour tester la liaison actif-incident)

---

## 🧪 Scénario de Test Complet

### **Scénario : Problème réseau affectant plusieurs utilisateurs**

---

## 📝 **ÉTAPE 1 : Créer un incident (User)**

### **Action :**
1. Connectez-vous en tant qu'**User** (`user@test.com`)
2. Allez dans **"Soumettre Incident"**
3. Remplissez le formulaire :
   - **Créer l'incident pour** : "Moi" (ou "Une autre" si vous voulez tester)
   - **Titre** : "Pas de connexion internet - Bureau 101"
   - **Description** : "Je n'ai plus d'accès à internet depuis ce matin. Le câble réseau est bien branché mais aucune connexion."
   - **Type** : Matériel
   - **Catégorie** : Réseau
   - **Priorité** : Haute
   - **Éléments associés** :
     - Sélectionnez "Mes appareils" ou "Recherche complète"
     - Choisissez un actif (ex: "Ordinateur Bureau 101")
4. Cliquez sur **"Soumettre"**

### **Résultat attendu :**
- ✅ Un incident est créé avec un numéro de ticket (ex: `IN-00008`)
- ✅ Message de confirmation : "Incident créé avec succès"
- ✅ L'incident apparaît dans **"Mes Incidents"** avec le statut **"Ouvert"**
- ✅ Un audit log est créé : "INCIDENT_CREATED"

### **Vérification :**
- Allez dans **"Mes Incidents"** → Cliquez sur l'incident
- Vérifiez que toutes les informations sont correctes
- Vérifiez que l'actif associé est affiché

---

## 📝 **ÉTAPE 2 : Créer d'autres incidents similaires (User)**

### **Action :**
Répétez l'étape 1 pour créer **2 autres incidents similaires** :

**Incident 2 :**
- **Titre** : "Connexion réseau coupée - Bureau 205"
- **Description** : "Impossible de se connecter au réseau. L'icône réseau affiche une croix rouge."
- **Type** : Matériel
- **Catégorie** : Réseau
- **Priorité** : Haute

**Incident 3 :**
- **Titre** : "Internet ne fonctionne pas - Bureau 310"
- **Description** : "Aucune connexion internet disponible. J'ai redémarré l'ordinateur sans résultat."
- **Type** : Matériel
- **Catégorie** : Réseau
- **Priorité** : Haute

### **Résultat attendu :**
- ✅ 3 incidents créés avec des numéros de ticket différents
- ✅ Tous les incidents sont en statut **"Ouvert"**

---

## 📝 **ÉTAPE 3 : Ajouter un commentaire (User)**

### **Action :**
1. Sur la page de détails du **premier incident** (IN-00008)
2. Descendez jusqu'à la section **"Commentaires"**
3. Dans le champ texte, écrivez : "J'ai essayé de débrancher et rebrancher le câble réseau, mais ça ne change rien."
4. Cliquez sur **"Ajouter un commentaire"**

### **Résultat attendu :**
- ✅ Le commentaire apparaît immédiatement dans la liste
- ✅ Votre nom et la date/heure sont affichés
- ✅ Un audit log est créé : "COMMENT_ADDED"
- ✅ Le commentaire est visible dans la section "Historique"

### **Vérification :**
- Vérifiez que le commentaire apparaît avec votre nom
- Vérifiez que la date/heure est correcte
- Vérifiez que le commentaire apparaît dans l'historique

---

## 📝 **ÉTAPE 4 : Ajouter une pièce jointe (User)**

### **Action :**
1. Sur la page de détails du **premier incident** (IN-00008)
2. Descendez jusqu'à la section **"Pièces jointes"**
3. Cliquez sur **"Choisir un fichier"**
4. Sélectionnez un fichier (ex: capture d'écran de l'erreur réseau)
5. Le fichier est automatiquement uploadé

### **Résultat attendu :**
- ✅ Le fichier apparaît dans la liste des pièces jointes
- ✅ Le nom du fichier, la taille et la date d'upload sont affichés
- ✅ Un audit log est créé : "ATTACHMENT_UPLOADED"
- ✅ Le fichier apparaît dans l'historique

### **Vérification :**
- Vérifiez que le fichier est listé
- Vérifiez que vous pouvez télécharger le fichier
- Vérifiez que le fichier apparaît dans l'historique

---

## 📝 **ÉTAPE 5 : Voir les incidents (DSI)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI** (`dsi@test.com`)
2. Allez dans **"Gestion Incidents"**
3. Vous devriez voir les 3 incidents créés

### **Résultat attendu :**
- ✅ Les 3 incidents apparaissent dans la liste
- ✅ Tous sont en statut **"Ouvert"**
- ✅ Priorité **"Haute"** affichée
- ✅ Type **"Matériel"** affiché

### **Vérification :**
- Vérifiez que les 3 incidents sont visibles
- Vérifiez que les informations sont correctes

---

## 📝 **ÉTAPE 6 : Créer un problème (DSI)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"+ Créer un problème"**
3. Remplissez le formulaire :
   - **Titre** : "Panne réseau - Bâtiment A"
   - **Description** : "Plusieurs utilisateurs des bureaux 101, 205 et 310 signalent une perte de connexion internet simultanée. Probable défaillance du switch réseau du bâtiment A."
   - **Statut** : Nouveau
   - **Urgence** : Élevée
   - **Impact** : Élevée
   - **Priorité** : Élevée
   - **Durée totale (heures)** : 4
   - **Onglet "Analyse"** :
     - **Symptômes** : "Plusieurs utilisateurs n'ont plus de connexion internet. Les câbles réseau sont bien branchés mais pas de signal."
     - **Causes** : "Le switch réseau principal du bâtiment A semble défectueux. Probable panne matérielle."
     - **Impacts** : "3 utilisateurs bloqués, impossible de travailler, perte de productivité."
4. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème est créé avec succès
- ✅ Le problème apparaît dans la liste des problèmes
- ✅ Message de confirmation : "Problème créé avec succès"

### **Vérification :**
- Allez dans **"Problèmes"** → Vérifiez que le problème est listé
- Cliquez sur le problème → Vérifiez que toutes les informations sont correctes

---

## 📝 **ÉTAPE 7 : Lier les incidents au problème (DSI)**

### **Action :**
1. Allez dans **"Gestion Incidents"**
2. Cliquez sur le **premier incident** (IN-00008) pour ouvrir ses détails
3. Descendez jusqu'à la section **"Problème associé"**
4. Cliquez sur le menu déroulant **"Sélectionner un problème à lier..."**
5. Sélectionnez **"Panne réseau - Bâtiment A"**
6. Répétez pour les **2 autres incidents** (IN-00007 et IN-00006)

### **Résultat attendu :**
- ✅ Chaque incident est lié au problème
- ✅ La section "Problème associé" affiche le problème lié
- ✅ Un lien "Voir le problème" apparaît
- ✅ Un audit log est créé pour chaque liaison : "PROBLEM_LINKED"

### **Vérification :**
- Vérifiez que les 3 incidents affichent le même problème lié
- Cliquez sur "Voir le problème" → Vérifiez que vous êtes redirigé vers la page du problème
- Dans la page du problème, vérifiez que les 3 incidents sont listés dans "Incidents liés"

---

## 📝 **ÉTAPE 8 : Assigner le problème à un technicien (DSI)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"Panne réseau - Bâtiment A"**
3. Cliquez sur **"Modifier"** (ou ouvrez le formulaire d'édition)
4. Dans le champ **"Assigné à"**, sélectionnez un technicien (ex: "Technician 2")
5. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème est assigné au technicien
- ✅ Le problème apparaît dans "Mes Tâches" du technicien (via les incidents liés)
- ✅ Un audit log est créé : "PROBLEM_ASSIGNED"

### **Vérification :**
- Vérifiez que le problème affiche le technicien assigné
- Notez le nom du technicien assigné pour l'étape suivante

---

## 📝 **ÉTAPE 9 : Voir les incidents liés (Technicien)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **Technicien** (`technician@test.com`)
2. Allez dans **"Mes Tâches"**
3. Vous devriez voir les **3 incidents** liés au problème

### **Résultat attendu :**
- ✅ Les 3 incidents apparaissent dans "Mes Tâches"
- ✅ Les incidents sont en statut **"Assigné"** ou **"Ouvert"**
- ✅ Vous pouvez voir tous les détails des incidents

### **Vérification :**
- Vérifiez que les 3 incidents sont visibles
- Vérifiez que vous pouvez cliquer sur chaque incident pour voir les détails

---

## 📝 **ÉTAPE 10 : Vérifier le SLA (Technicien)**

### **Action :**
1. Cliquez sur un des incidents pour ouvrir ses détails
2. Descendez jusqu'à la section **"Informations SLA"**

### **Résultat attendu :**
- ✅ La section SLA est visible
- ✅ **Temps cible (SLA)** : affiché (ex: 4h pour priorité Haute)
- ✅ **Temps écoulé** : affiché (ex: 0h 30min)
- ✅ **Temps restant** : affiché (ex: 3h 30min)
- ✅ **Barre de progression** : affichée avec couleur (vert si dans les temps)
- ✅ **Badge de statut** : "Dans les temps" (vert)

### **Vérification :**
- Vérifiez que toutes les informations SLA sont correctes
- Vérifiez que la barre de progression est visible
- Vérifiez que le badge de statut est correct

---

## 📝 **ÉTAPE 11 : Changer le statut d'un incident (Technicien)**

### **Action :**
1. Dans **"Mes Tâches"**, trouvez un des incidents liés au problème
2. Dans la colonne **"Statut"**, cliquez sur le menu déroulant
3. Changez le statut de **"Assigné"** à **"En cours"**

### **Résultat attendu :**
- ✅ Le statut change immédiatement
- ✅ L'incident passe à **"En cours"**
- ✅ Un audit log est créé : "STATUS_UPDATED"
- ✅ Le changement apparaît dans l'historique

### **Vérification :**
- Vérifiez que le statut a changé
- Ouvrez les détails de l'incident → Vérifiez que le changement apparaît dans l'historique

---

## 📝 **ÉTAPE 12 : Ajouter un commentaire interne (Technicien)**

### **Action :**
1. Ouvrez les détails d'un des incidents
2. Descendez jusqu'à la section **"Commentaires"**
3. Dans le champ texte, écrivez : "J'ai vérifié le switch réseau. Le port 5 est défectueux. Je vais le remplacer."
4. **Note** : Le commentaire est automatiquement marqué comme interne (technicien)
5. Cliquez sur **"Ajouter un commentaire"**

### **Résultat attendu :**
- ✅ Le commentaire apparaît avec le badge **"Interne"** (orange)
- ✅ Le commentaire est visible uniquement par DSI/Technicien
- ✅ Un audit log est créé : "COMMENT_ADDED"
- ✅ Le commentaire apparaît dans l'historique

### **Vérification :**
- Vérifiez que le badge "Interne" est affiché
- Vérifiez que le commentaire apparaît dans l'historique

---

## 📝 **ÉTAPE 13 : Résoudre le problème (Technicien)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"Panne réseau - Bâtiment A"**
3. Cliquez sur **"Modifier"**
4. Changez le **statut** de **"Nouveau"** à **"Résolu"**
5. Dans l'onglet **"Analyse"**, complétez :
   - **Causes** : "Switch réseau défectueux. Port 5 en panne."
   - **Impacts** : "3 utilisateurs affectés pendant 2 heures."
6. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème passe au statut **"Résolu"**
- ✅ **Les 3 incidents liés sont automatiquement résolus** ✅
- ✅ Un commentaire automatique est ajouté à chaque incident : "Résolu automatiquement via le problème : Panne réseau - Bâtiment A"
- ✅ Un audit log est créé pour chaque incident : "AUTO_RESOLVED"

### **Vérification :**
1. Retournez dans **"Mes Tâches"**
2. Vérifiez que les 3 incidents sont maintenant en statut **"Résolu"**
3. Ouvrez un des incidents → Vérifiez que :
   - Le statut est **"Résolu"**
   - Le commentaire automatique est présent
   - L'audit log "AUTO_RESOLVED" est dans l'historique

---

## 📝 **ÉTAPE 14 : Vérifier la résolution automatique (User)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant qu'**User** (`user@test.com`)
2. Allez dans **"Mes Incidents"**
3. Vous devriez voir que vos incidents sont maintenant **"Résolus"**

### **Résultat attendu :**
- ✅ Les incidents sont en statut **"Résolu"**
- ✅ Le commentaire automatique est visible
- ✅ Le commentaire interne du technicien **N'EST PAS visible** (correct !)

### **Vérification :**
- Ouvrez un des incidents
- Vérifiez que le statut est **"Résolu"**
- Vérifiez que le commentaire automatique est visible
- Vérifiez que le commentaire interne du technicien n'est **PAS visible** (c'est correct)

---

## 📝 **ÉTAPE 15 : Valider la résolution (User)**

### **Action :**
1. Sur la page de détails d'un des incidents résolus
2. Cliquez sur le bouton **"Valider la résolution"** (vert, en haut à droite)

### **Résultat attendu :**
- ✅ L'incident passe au statut **"Validé"**
- ✅ Un audit log est créé : "INCIDENT_VALIDATED"
- ✅ Le changement apparaît dans l'historique
- ✅ Le bouton "Valider la résolution" disparaît

### **Vérification :**
- Vérifiez que le statut est maintenant **"Validé"**
- Vérifiez que le changement apparaît dans l'historique
- Répétez pour les 2 autres incidents

---

## 📝 **ÉTAPE 16 : Vérifier les statistiques (DSI)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI** (`dsi@test.com`)
2. Allez dans **"Statistiques"**

### **Résultat attendu :**
- ✅ Les KPIs sont mis à jour :
  - **Incidents résolus** : +3
  - **Incidents validés** : +3
  - **Taux de résolution** : mis à jour
- ✅ Les graphiques montrent les nouveaux incidents
- ✅ La courbe "Tendance des incidents" inclut les nouveaux statuts

### **Vérification :**
- Vérifiez que les statistiques sont correctes
- Vérifiez que les graphiques sont mis à jour

---

## 📝 **ÉTAPE 17 : Vérifier l'historique complet (DSI)**

### **Action :**
1. Allez dans **"Gestion Incidents"**
2. Cliquez sur un des incidents validés
3. Descendez jusqu'à la section **"Historique"**

### **Résultat attendu :**
- ✅ L'historique affiche **toutes les actions** dans l'ordre chronologique :
  1. Création de l'incident (User)
  2. Ajout de commentaire (User)
  3. Upload de pièce jointe (User)
  4. Liaison au problème (DSI)
  5. Changement de statut (Technicien)
  6. Ajout de commentaire interne (Technicien)
  7. Résolution automatique (Système)
  8. Validation (User)
- ✅ Chaque action affiche :
   - Icône appropriée
   - Nom de l'utilisateur
   - Date et heure
   - Détails de l'action

### **Vérification :**
- Vérifiez que toutes les actions sont présentes
- Vérifiez que l'ordre chronologique est correct
- Vérifiez que les détails sont complets

---

## 📝 **ÉTAPE 18 : Vérifier les pièces jointes (DSI)**

### **Action :**
1. Sur la page de détails d'un incident
2. Descendez jusqu'à la section **"Pièces jointes"**

### **Résultat attendu :**
- ✅ La pièce jointe uploadée par l'utilisateur est visible
- ✅ Vous pouvez télécharger le fichier
- ✅ Vous pouvez supprimer le fichier (si vous êtes DSI/Admin)

### **Vérification :**
- Vérifiez que le fichier est listé
- Testez le téléchargement
- Testez la suppression (si nécessaire)

---

## 📝 **ÉTAPE 19 : Vérifier le problème résolu (DSI)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"Panne réseau - Bâtiment A"**

### **Résultat attendu :**
- ✅ Le problème est en statut **"Résolu"**
- ✅ Les 3 incidents liés sont listés
- ✅ Tous les incidents sont en statut **"Résolu"** ou **"Validé"**

### **Vérification :**
- Vérifiez que le statut du problème est correct
- Vérifiez que les incidents liés sont tous résolus

---

## 📝 **ÉTAPE 20 : Clôturer les incidents (DSI - Optionnel)**

### **Action :**
1. Allez dans **"Gestion Incidents"**
2. Pour chaque incident validé, vous pouvez le clôturer (si la fonctionnalité existe)

### **Résultat attendu :**
- ✅ Les incidents passent au statut **"Clôturé"**
- ✅ Un audit log est créé : "INCIDENT_CLOSED"

---

## ✅ **CHECKLIST DE VALIDATION**

### **Fonctionnalités testées :**
- [ ] Création d'incident avec actif associé
- [ ] Ajout de commentaire (User)
- [ ] Upload de pièce jointe
- [ ] Création de problème (DSI)
- [ ] Liaison incidents-problème (DSI)
- [ ] Assignation de problème (DSI)
- [ ] Affichage des incidents liés (Technicien)
- [ ] Affichage SLA
- [ ] Changement de statut (Technicien)
- [ ] Commentaire interne (Technicien)
- [ ] Résolution automatique des incidents (via problème)
- [ ] Validation d'incident (User)
- [ ] Historique complet
- [ ] Statistiques mises à jour

### **Points de vérification :**
- [ ] Les commentaires internes ne sont **PAS** visibles par les Users
- [ ] Les incidents liés apparaissent dans "Mes Tâches" du technicien
- [ ] La résolution automatique fonctionne correctement
- [ ] L'historique affiche toutes les actions
- [ ] Le SLA est calculé et affiché correctement
- [ ] Les pièces jointes sont uploadées et téléchargeables

---

## 🎯 **Résultat Final Attendu**

À la fin du test, vous devriez avoir :

1. ✅ **3 incidents créés** par l'utilisateur
2. ✅ **1 problème créé** par le DSI
3. ✅ **3 incidents liés** au problème
4. ✅ **Problème assigné** au technicien
5. ✅ **3 incidents automatiquement résolus** quand le problème est résolu
6. ✅ **3 incidents validés** par l'utilisateur
7. ✅ **Historique complet** pour chaque incident
8. ✅ **Statistiques mises à jour** dans le dashboard DSI

---

## 📊 **Temps Estimé**

- **Étape 1-4** (User) : 10 minutes
- **Étape 5-8** (DSI) : 15 minutes
- **Étape 9-12** (Technicien) : 15 minutes
- **Étape 13-15** (Technicien + User) : 10 minutes
- **Étape 16-20** (Vérifications) : 10 minutes

**Total : ~60 minutes** pour un test complet

---

## 🐛 **Problèmes Potentiels à Surveiller**

1. **Commentaires internes visibles par Users** → Vérifier la logique de filtrage
2. **Incidents liés non visibles dans "Mes Tâches"** → Vérifier la logique backend
3. **Résolution automatique ne fonctionne pas** → Vérifier `updateProblem` dans `db.ts`
4. **SLA non affiché** → Vérifier la configuration SLA et la requête
5. **Pièces jointes non uploadées** → Vérifier l'endpoint `/api/upload`

---

## 📝 **Notes**

- Ce test couvre **toutes les fonctionnalités principales** de l'application
- Si toutes les étapes passent, l'application est **fonctionnelle et complète**
- Les problèmes rencontrés doivent être documentés et corrigés

---

**Bon test ! 🚀**





























