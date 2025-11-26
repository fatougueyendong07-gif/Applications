# Guide de Test Bout en Bout - Exemple 2 : Problème Applicatif

**Date :** Décembre 2024  
**Scénario :** Problème d'application logicielle affectant plusieurs utilisateurs

---

## 🎯 **OBJECTIF DU TEST**

Tester le workflow complet avec un scénario différent :
- Problème **applicatif** (au lieu de matériel)
- Création d'actif
- Utilisation de la FAQ
- Workflow complet jusqu'à la clôture

---

## 📋 **PRÉREQUIS**

### **1. Utilisateurs créés**

Assurez-vous d'avoir 3 comptes :

```bash
# Option 1 : Utiliser les scripts
cd gestion_incidents_app
node scripts/setup-users.js
```

**Comptes créés :**
- **User** : `user@example.com` / `user123`
- **DSI** : `dsi@example.com` / `dsi123`
- **Technicien** : `technician@example.com` / `tech123`

**OU créer manuellement :**

```bash
# Créer User
node scripts/update-user-password.js user@example.com user123 user

# Créer DSI
node scripts/update-user-password.js dsi@example.com dsi123 dsi

# Créer Technicien
node scripts/update-user-password.js technician@example.com tech123 technician
```

### **2. Vérifier les utilisateurs**

```bash
node scripts/list-users.js
```

### **3. Serveur démarré**

```bash
# Terminal 1 : Backend
npm run dev

# Terminal 2 : Frontend (si nécessaire)
# Le frontend est servi par le backend
```

---

## 🧪 **SCÉNARIO : Problème d'Application Logicielle**

**Contexte :** Plusieurs utilisateurs signalent que l'application de gestion de documents ne s'ouvre plus. Le problème semble affecter tous les utilisateurs du département Finance.

---

## 📝 **ÉTAPE 1 : Créer un actif (DSI)**

### **Action :**
1. Connectez-vous en tant que **DSI** (`dsi@example.com` / `dsi123`)
2. Allez dans **"Actifs"** → Cliquez sur **"Ordinateurs"**
3. Cliquez sur **"+ Ajouter"**
4. Remplissez le formulaire :

**Onglet "Informations principales" :**
- **Nom** : "PC Finance - Bureau 201"
- **Type** : Ordinateur
- **Fabricant** : Dell
- **Modèle** : OptiPlex 7090
- **Numéro de série** : SN-2024-001
- **Statut** : En service
- **Localisation** : Bâtiment A - Bureau 201
- **Utilisateur** : Sélectionnez "Utilisateur Test" (user@example.com)
- **Date d'achat** : 01/01/2024
- **Fin de garantie** : 01/01/2027

**Onglet "Informations complémentaires" :**
- **Notes** : "Ordinateur principal du département Finance"

5. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ L'actif est créé avec succès
- ✅ Un numéro d'actif est généré (ex: `AST-00001`)
- ✅ L'actif apparaît dans la liste
- ✅ Message de confirmation : "Actif créé avec succès"

### **Vérification :**
- Allez dans **"Actifs"** → **"Ordinateurs"**
- Vérifiez que l'actif est listé
- Cliquez sur l'actif → Vérifiez que toutes les informations sont correctes

---

## 📝 **ÉTAPE 2 : Créer un article FAQ (DSI)**

### **Action :**
1. Restez connecté en tant que **DSI**
2. Allez dans **"FAQ"** (si visible) ou créez via le menu utilisateur
3. Cliquez sur l'onglet **"Gérer"**
4. Cliquez sur **"Poster"** (créer un nouvel article)
5. Remplissez le formulaire :
   - **Titre** : "L'application ne s'ouvre pas - Solution rapide"
   - **Contenu** : 
     ```
     Si l'application de gestion de documents ne s'ouvre pas :
     1. Vérifiez que vous êtes connecté au réseau
     2. Redémarrez l'application
     3. Vérifiez que le service est actif
     4. Contactez le support si le problème persiste
     ```
   - **Catégorie** : Logiciel
   - **Tags** : application, logiciel, problème
   - **Publié** : ✅ Cocher (pour que les utilisateurs le voient)
6. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ L'article FAQ est créé
- ✅ L'article apparaît dans l'onglet "Recherche" et "Parcourir"
- ✅ Message de confirmation : "Article créé avec succès"

### **Vérification :**
- Allez dans **"FAQ"** → Onglet **"Recherche"**
- Recherchez "application" → Vérifiez que l'article apparaît
- Allez dans **"Parcourir"** → Cliquez sur le badge "Logiciel" → Vérifiez que l'article apparaît

---

## 📝 **ÉTAPE 3 : Créer un incident (User)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant qu'**User** (`user@example.com` / `user123`)
2. Allez dans **"Soumettre Incident"**
3. Remplissez le formulaire :
   - **Créer l'incident pour** : "Moi"
   - **Titre** : "Application de gestion de documents ne s'ouvre plus"
   - **Description** : 
     ```
     Depuis ce matin, l'application de gestion de documents ne s'ouvre plus.
     Quand je clique sur l'icône, rien ne se passe.
     J'ai essayé de redémarrer l'ordinateur mais le problème persiste.
     ```
   - **Type** : Logiciel
   - **Catégorie** : Logiciel
   - **Priorité** : Haute
   - **Éléments associés** :
     - Cliquez sur **"Mes appareils"**
     - Sélectionnez **"PC Finance - Bureau 201"** (l'actif créé à l'étape 1)
4. Cliquez sur **"Soumettre"**

### **Résultat attendu :**
- ✅ Un incident est créé avec un numéro de ticket (ex: `IN-00009`)
- ✅ Message de confirmation : "Incident créé avec succès"
- ✅ L'incident apparaît dans **"Mes Incidents"** avec le statut **"Ouvert"**
- ✅ L'actif associé est affiché dans les détails

### **Vérification :**
- Allez dans **"Mes Incidents"**
- Cliquez sur l'incident créé
- Vérifiez que :
  - Le numéro de ticket est affiché
  - Le statut est **"Ouvert"**
  - L'actif "PC Finance - Bureau 201" est affiché dans "Éléments associés"
  - Toutes les informations sont correctes

---

## 📝 **ÉTAPE 4 : Consulter la FAQ (User)**

### **Action :**
1. Restez connecté en tant qu'**User**
2. Allez dans **"FAQ"**
3. Dans l'onglet **"Recherche"**, tapez : "application"
4. Cliquez sur **"Recherche"**

### **Résultat attendu :**
- ✅ L'article créé à l'étape 2 apparaît dans les résultats
- ✅ Vous pouvez lire le contenu de l'article

### **Vérification :**
- Cliquez sur l'article → Vérifiez que le contenu s'affiche
- Allez dans l'onglet **"Parcourir"** → Cliquez sur le badge **"Logiciel"** → Vérifiez que l'article apparaît

---

## 📝 **ÉTAPE 5 : Ajouter un commentaire et une pièce jointe (User)**

### **Action :**
1. Retournez dans **"Mes Incidents"**
2. Cliquez sur l'incident créé (IN-00009)
3. **Ajouter un commentaire :**
   - Descendez jusqu'à la section **"Commentaires"**
   - Écrivez : "J'ai essayé de redémarrer plusieurs fois mais ça ne fonctionne toujours pas."
   - Cliquez sur **"Ajouter un commentaire"**

4. **Ajouter une pièce jointe :**
   - Descendez jusqu'à la section **"Pièces jointes"**
   - Cliquez sur **"Choisir un fichier"**
   - Sélectionnez un fichier (ex: capture d'écran de l'erreur)
   - Le fichier est automatiquement uploadé

### **Résultat attendu :**
- ✅ Le commentaire apparaît avec votre nom et la date
- ✅ La pièce jointe apparaît dans la liste avec nom, taille, date
- ✅ Les deux actions apparaissent dans l'historique

### **Vérification :**
- Vérifiez que le commentaire est visible
- Vérifiez que la pièce jointe est listée
- Descendez jusqu'à **"Historique"** → Vérifiez que les actions apparaissent

---

## 📝 **ÉTAPE 6 : Créer d'autres incidents similaires (User)**

### **Action :**
Répétez l'étape 3 pour créer **2 autres incidents** :

**Incident 2 :**
- **Titre** : "Application documents inaccessible - Bureau 205"
- **Description** : "L'application ne répond plus. J'ai besoin d'accéder à mes documents urgents."
- **Type** : Logiciel
- **Catégorie** : Logiciel
- **Priorité** : Haute
- **Éléments associés** : Créez un nouvel actif ou utilisez un existant

**Incident 3 :**
- **Titre** : "Impossible d'ouvrir l'application - Bureau 310"
- **Description** : "L'application de gestion de documents ne démarre pas. Message d'erreur affiché."
- **Type** : Logiciel
- **Catégorie** : Logiciel
- **Priorité** : Haute

### **Résultat attendu :**
- ✅ 3 incidents créés au total
- ✅ Tous en statut **"Ouvert"**
- ✅ Tous de type **"Logiciel"**

---

## 📝 **ÉTAPE 7 : Voir les incidents (DSI)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI** (`dsi@example.com` / `dsi123`)
2. Allez dans **"Gestion Incidents"**
3. Vous devriez voir les 3 incidents créés

### **Résultat attendu :**
- ✅ Les 3 incidents apparaissent dans la liste
- ✅ Tous sont en statut **"Ouvert"**
- ✅ Priorité **"Haute"** affichée
- ✅ Type **"Logiciel"** affiché

### **Vérification :**
- Vérifiez que les 3 incidents sont visibles
- Cliquez sur un incident → Vérifiez que tous les détails sont corrects
- Vérifiez que les commentaires et pièces jointes sont visibles

---

## 📝 **ÉTAPE 8 : Créer un problème (DSI)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"+ Créer un problème"**
3. Remplissez le formulaire :

**Onglet "Informations principales" :**
- **Titre** : "Panne application gestion documents - Département Finance"
- **Description** : 
  ```
  Plusieurs utilisateurs du département Finance signalent que l'application 
  de gestion de documents ne s'ouvre plus. Le problème semble affecter 
  tous les utilisateurs du département simultanément. Probable problème 
  de serveur ou de licence.
  ```
- **Statut** : Nouveau
- **Urgence** : Élevée
- **Impact** : Élevée
- **Priorité** : Élevée
- **Catégorie** : Logiciel
- **Durée totale (heures)** : 6
- **Assigné à** : Laissez vide pour l'instant

**Onglet "Analyse" :**
- **Symptômes** : 
  ```
  - L'application ne s'ouvre pas quand on clique sur l'icône
  - Aucun message d'erreur affiché
  - Problème affecte plusieurs utilisateurs simultanément
  - Redémarrage de l'ordinateur ne résout pas le problème
  ```
- **Causes** : 
  ```
  - Serveur d'application peut-être en panne
  - Licence d'application peut-être expirée
  - Mise à jour récente peut avoir causé un problème
  - Problème de connexion au serveur central
  ```
- **Impacts** : 
  ```
  - 3 utilisateurs du département Finance bloqués
  - Impossible d'accéder aux documents importants
  - Perte de productivité
  - Risque de retard sur les dossiers urgents
  ```

4. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème est créé avec succès
- ✅ Le problème apparaît dans la liste
- ✅ Message de confirmation : "Problème créé avec succès"

### **Vérification :**
- Allez dans **"Problèmes"** → Vérifiez que le problème est listé
- Cliquez sur le problème → Vérifiez que toutes les informations sont correctes

---

## 📝 **ÉTAPE 9 : Lier les incidents au problème (DSI)**

### **Action :**
1. Allez dans **"Gestion Incidents"**
2. Cliquez sur le **premier incident** (IN-00009) pour ouvrir ses détails
3. Descendez jusqu'à la section **"Problème associé"**
4. Cliquez sur le menu déroulant **"Sélectionner un problème à lier..."**
5. Sélectionnez **"Panne application gestion documents - Département Finance"**
6. Répétez pour les **2 autres incidents**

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

## 📝 **ÉTAPE 10 : Assigner le problème à un technicien (DSI)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"Panne application gestion documents - Département Finance"**
3. Cliquez sur **"Modifier"** (ou ouvrez le formulaire d'édition)
4. Dans le champ **"Assigné à"**, sélectionnez **"Technicien Support"** (technician@example.com)
5. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème est assigné au technicien
- ✅ Le problème apparaît dans "Mes Tâches" du technicien (via les incidents liés)
- ✅ Un audit log est créé : "PROBLEM_ASSIGNED"

### **Vérification :**
- Vérifiez que le problème affiche le technicien assigné
- Notez le nom du technicien assigné pour l'étape suivante

---

## 📝 **ÉTAPE 11 : Voir les incidents liés (Technicien)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **Technicien** (`technician@example.com` / `tech123`)
2. Allez dans **"Mes Tâches"**
3. Vous devriez voir les **3 incidents** liés au problème

### **Résultat attendu :**
- ✅ Les 3 incidents apparaissent dans "Mes Tâches"
- ✅ Les incidents sont en statut **"Assigné"** ou **"Ouvert"**
- ✅ Vous pouvez voir tous les détails des incidents

### **Vérification :**
- Vérifiez que les 3 incidents sont visibles
- Cliquez sur un incident → Vérifiez que vous pouvez voir :
  - Les détails complets
  - Les commentaires (y compris les commentaires internes si vous êtes technicien)
  - Les pièces jointes
  - Le problème associé

---

## 📝 **ÉTAPE 12 : Vérifier le SLA (Technicien)**

### **Action :**
1. Cliquez sur un des incidents pour ouvrir ses détails
2. Descendez jusqu'à la section **"Informations SLA"**

### **Résultat attendu :**
- ✅ La section SLA est visible
- ✅ **Temps cible (SLA)** : affiché (ex: 4h pour priorité Haute)
- ✅ **Temps écoulé** : affiché (ex: 1h 15min)
- ✅ **Temps restant** : affiché (ex: 2h 45min)
- ✅ **Barre de progression** : affichée avec couleur (vert si dans les temps)
- ✅ **Badge de statut** : "Dans les temps" (vert)

### **Vérification :**
- Vérifiez que toutes les informations SLA sont correctes
- Vérifiez que la barre de progression est visible
- Vérifiez que le badge de statut est correct

---

## 📝 **ÉTAPE 13 : Changer le statut d'un incident (Technicien)**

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

## 📝 **ÉTAPE 14 : Ajouter un commentaire interne (Technicien)**

### **Action :**
1. Ouvrez les détails d'un des incidents
2. Descendez jusqu'à la section **"Commentaires"**
3. Dans le champ texte, écrivez : 
   ```
   J'ai vérifié le serveur d'application. Le service est arrêté.
   Je vais redémarrer le service et vérifier les logs.
   ```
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

## 📝 **ÉTAPE 15 : Résoudre le problème (Technicien)**

### **Action :**
1. Allez dans **"Problèmes"**
2. Cliquez sur **"Panne application gestion documents - Département Finance"**
3. Cliquez sur **"Modifier"**
4. Changez le **statut** de **"Nouveau"** à **"Résolu"**
5. Dans l'onglet **"Analyse"**, complétez :
   - **Causes** : "Le service d'application était arrêté. Redémarrage effectué."
   - **Impacts** : "3 utilisateurs affectés pendant 3 heures. Service restauré."
6. Cliquez sur **"Enregistrer"**

### **Résultat attendu :**
- ✅ Le problème passe au statut **"Résolu"**
- ✅ **Les 3 incidents liés sont automatiquement résolus** ✅
- ✅ Un commentaire automatique est ajouté à chaque incident : 
  ```
  "Résolu automatiquement via le problème : Panne application gestion 
  documents - Département Finance"
  ```
- ✅ Un audit log est créé pour chaque incident : "AUTO_RESOLVED"

### **Vérification :**
1. Retournez dans **"Mes Tâches"**
2. Vérifiez que les 3 incidents sont maintenant en statut **"Résolu"**
3. Ouvrez un des incidents → Vérifiez que :
   - Le statut est **"Résolu"**
   - Le commentaire automatique est présent
   - L'audit log "AUTO_RESOLVED" est dans l'historique

---

## 📝 **ÉTAPE 16 : Vérifier la résolution automatique (User)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant qu'**User** (`user@example.com` / `user123`)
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

## 📝 **ÉTAPE 17 : Valider la résolution (User)**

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

## 📝 **ÉTAPE 18 : Vérifier les statistiques (DSI)**

### **Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI** (`dsi@example.com` / `dsi123`)
2. Allez dans **"Statistiques"**

### **Résultat attendu :**
- ✅ Les KPIs sont mis à jour :
  - **Incidents résolus** : +3
  - **Incidents validés** : +3
  - **Taux de résolution** : mis à jour
- ✅ Les graphiques montrent les nouveaux incidents
- ✅ La courbe "Tendance des incidents" inclut les nouveaux statuts (résolus, validés)

### **Vérification :**
- Vérifiez que les statistiques sont correctes
- Vérifiez que les graphiques sont mis à jour
- Vérifiez que la courbe de tendance inclut les statuts "Résolus" et "Validés"

---

## 📝 **ÉTAPE 19 : Vérifier l'historique complet (DSI)**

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

## 📝 **ÉTAPE 20 : Vérifier les actifs (DSI)**

### **Action :**
1. Allez dans **"Actifs"** → **"Ordinateurs"**
2. Cliquez sur l'actif créé à l'étape 1 : **"PC Finance - Bureau 201"**
3. Vérifiez qu'il y a une section **"Historique des incidents"** ou **"Incidents liés"**

### **Résultat attendu :**
- ✅ L'actif affiche l'incident qui lui est associé
- ✅ Vous pouvez voir l'historique des incidents liés à cet actif

### **Vérification :**
- Vérifiez que l'incident créé à l'étape 3 est listé
- Vérifiez que vous pouvez cliquer sur l'incident pour voir ses détails

---

## 📝 **ÉTAPE 21 : Clôturer les incidents (DSI - Optionnel)**

### **Action :**
1. Allez dans **"Gestion Incidents"**
2. Pour chaque incident validé, vous pouvez le clôturer (si la fonctionnalité existe)

### **Résultat attendu :**
- ✅ Les incidents passent au statut **"Clôturé"**
- ✅ Un audit log est créé : "INCIDENT_CLOSED"

---

## ✅ **CHECKLIST DE VALIDATION**

### **Fonctionnalités testées :**
- [ ] Création d'actif (DSI)
- [ ] Création d'article FAQ (DSI)
- [ ] Consultation de la FAQ (User)
- [ ] Création d'incident avec actif associé (User)
- [ ] Ajout de commentaire (User)
- [ ] Upload de pièce jointe (User)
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
- [ ] Historique des incidents par actif

### **Points de vérification :**
- [ ] Les commentaires internes ne sont **PAS** visibles par les Users
- [ ] Les incidents liés apparaissent dans "Mes Tâches" du technicien
- [ ] La résolution automatique fonctionne correctement
- [ ] L'historique affiche toutes les actions
- [ ] Le SLA est calculé et affiché correctement
- [ ] Les pièces jointes sont uploadées et téléchargeables
- [ ] Les actifs sont correctement liés aux incidents
- [ ] La FAQ est accessible et fonctionnelle

---

## 🎯 **RÉSULTAT FINAL ATTENDU**

À la fin du test, vous devriez avoir :

1. ✅ **1 actif créé** (PC Finance - Bureau 201)
2. ✅ **1 article FAQ créé** (L'application ne s'ouvre pas)
3. ✅ **3 incidents créés** par l'utilisateur (tous de type Logiciel)
4. ✅ **1 problème créé** par le DSI
5. ✅ **3 incidents liés** au problème
6. ✅ **Problème assigné** au technicien
7. ✅ **3 incidents automatiquement résolus** quand le problème est résolu
8. ✅ **3 incidents validés** par l'utilisateur
9. ✅ **Historique complet** pour chaque incident
10. ✅ **Statistiques mises à jour** dans le dashboard DSI
11. ✅ **Historique des incidents** visible dans l'actif

---

## 📊 **TEMPS ESTIMÉ**

- **Étape 1-2** (DSI - Actif + FAQ) : 10 minutes
- **Étape 3-6** (User - Incidents + Commentaires + Pièces jointes) : 15 minutes
- **Étape 7-10** (DSI - Problème + Liaison) : 15 minutes
- **Étape 11-15** (Technicien - Traitement) : 15 minutes
- **Étape 16-21** (User + DSI - Validation + Vérifications) : 15 minutes

**Total : ~70 minutes** pour un test complet

---

## 🐛 **PROBLÈMES POTENTIELS À SURVEILLER**

1. **Commentaires internes visibles par Users** → Vérifier la logique de filtrage
2. **Incidents liés non visibles dans "Mes Tâches"** → Vérifier la logique backend
3. **Résolution automatique ne fonctionne pas** → Vérifier `updateProblem` dans `db.ts`
4. **SLA non affiché** → Vérifier la configuration SLA et la requête
5. **Pièces jointes non uploadées** → Vérifier l'endpoint `/api/upload`
6. **Actif non lié à l'incident** → Vérifier que `assetId` est bien enregistré
7. **FAQ non accessible** → Vérifier les permissions et la route

---

## 📝 **NOTES**

- Ce test couvre **toutes les fonctionnalités principales** de l'application
- Ce scénario teste un **problème applicatif** (différent du premier guide)
- Si toutes les étapes passent, l'application est **fonctionnelle et complète**
- Les problèmes rencontrés doivent être documentés et corrigés

---

## 🔄 **DIFFÉRENCES AVEC LE PREMIER GUIDE**

| Aspect | Guide 1 | Guide 2 (Ce guide) |
|--------|---------|-------------------|
| **Type de problème** | Matériel (Réseau) | Logiciel (Application) |
| **Actifs** | Non créés | Créés et liés |
| **FAQ** | Non utilisée | Créée et consultée |
| **Focus** | Workflow de base | Workflow complet + Actifs + FAQ |

---

**Bon test ! 🚀**

**Si vous rencontrez des problèmes, notez-les et faites-moi un retour !**





























