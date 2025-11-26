# Guide de Test Complet - Priorité 1

## 📋 Prérequis

Avant de commencer, assurez-vous d'avoir :
1. ✅ Appliqué toutes les migrations SQL (notamment `0007_add_incident_attachments.sql` et `0008_add_sla_config.sql`)
2. ✅ Au moins 3 comptes utilisateurs : un User, un DSI, un Technicien
3. ✅ Le serveur backend et frontend démarrés

---

## 🧪 Scénario de Test Complet

### **Étape 1 : Créer un incident (User)**

**Action :**
1. Connectez-vous en tant qu'**User**
2. Allez dans **"Soumettre Incident"**
3. Remplissez le formulaire :
   - **Titre** : "Mon ordinateur ne démarre plus"
   - **Description** : "Quand j'appuie sur le bouton d'alimentation, rien ne se passe. L'écran reste noir."
   - **Type** : Matériel
   - **Catégorie** : Ordinateur
   - **Priorité** : Haute
4. Cliquez sur **"Soumettre"**

**Résultat attendu :**
- ✅ Un incident est créé avec un numéro de ticket (ex: `IN-00001`)
- ✅ L'incident apparaît dans **"Mes Incidents"** avec le statut **"Ouvert"**
- ✅ Un audit log est créé : "INCIDENT_CREATED"

**Vérification :**
- Allez dans **"Mes Incidents"** → Cliquez sur l'incident
- Vous devriez voir la page de détails avec toutes les informations

---

### **Étape 2 : Ajouter un commentaire (User)**

**Action :**
1. Sur la page de détails de l'incident (créé à l'étape 1)
2. Descendez jusqu'à la section **"Commentaires"**
3. Dans le champ texte, écrivez : "J'ai essayé de débrancher et rebrancher l'alimentation, mais ça ne change rien."
4. Cliquez sur **"Ajouter un commentaire"**

**Résultat attendu :**
- ✅ Le commentaire apparaît immédiatement dans la liste
- ✅ Votre nom et la date/heure sont affichés
- ✅ Un audit log est créé : "COMMENT_ADDED"

**Vérification :**
- Le commentaire doit apparaître avec :
  - Votre nom d'utilisateur
  - La date et l'heure
  - Le contenu du commentaire

---

### **Étape 3 : Assigner l'incident (DSI)**

**Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI**
2. Allez dans **"Gestion Incidents"**
3. Trouvez l'incident créé à l'étape 1
4. Cliquez sur **"Assigner"** → Sélectionnez un **Technicien**
5. Cliquez sur **"Assigner"**

**Résultat attendu :**
- ✅ L'incident passe au statut **"Assigné"**
- ✅ Un audit log est créé : "INCIDENT_ASSIGNED"
- ✅ L'historique montre l'assignation

**Vérification :**
- Allez dans les détails de l'incident
- Dans la section **"Historique"**, vous devriez voir :
  - "Incident assigné" avec le nom du technicien
  - La date et l'heure de l'assignation

---

### **Étape 4 : Ajouter un commentaire interne (Technicien)**

**Action :**
1. Déconnectez-vous et connectez-vous en tant que **Technicien**
2. Allez dans **"Mes Tâches"**
3. Trouvez l'incident assigné
4. Cliquez sur l'incident pour voir les détails
5. Dans la section **"Commentaires"**, écrivez : "Je vais vérifier l'alimentation et la carte mère."
6. **Cochez** la case "Commentaire interne (visible uniquement par DSI/Technicien)"
7. Cliquez sur **"Ajouter un commentaire"**

**Résultat attendu :**
- ✅ Le commentaire apparaît avec un badge **"Interne"** (badge orange/ambre)
- ✅ Le commentaire est visible par le Technicien et le DSI
- ✅ Le commentaire **N'EST PAS** visible par l'User

**Vérification :**
- En tant que Technicien : le commentaire doit avoir le badge "Interne"
- Déconnectez-vous et reconnectez-vous en tant qu'User : le commentaire interne ne doit **PAS** apparaître

---

### **Étape 5 : Changer le statut (Technicien)**

**Action :**
1. Toujours en tant que **Technicien**, sur la page de détails de l'incident
2. Dans le tableau **"Mes Tâches"**, utilisez le menu déroulant **"Statut"**
3. Changez le statut de **"Assigné"** à **"En cours"**

**Résultat attendu :**
- ✅ Le statut change à **"En cours"**
- ✅ Un audit log est créé : "STATUS_UPDATED"
- ✅ L'historique montre le changement de statut

**Vérification :**
- Dans la section **"Historique"**, vous devriez voir :
  - "Statut modifié" avec les détails
  - Le nom du technicien qui a fait le changement
  - La date et l'heure

---

### **Étape 6 : Lier l'incident à un problème (DSI)**

**Action :**
1. Déconnectez-vous et connectez-vous en tant que **DSI**
2. Allez dans **"Problèmes"**
3. Cliquez sur **"+ Créer un problème"**
4. Remplissez :
   - **Titre** : "Panne d'alimentation - Bâtiment A"
   - **Description** : "Plusieurs ordinateurs du bâtiment A ont des problèmes d'alimentation."
   - **Statut** : Nouveau
   - **Priorité** : Haute
5. Cliquez sur **"Créer"**
6. Allez dans les détails de l'incident créé à l'étape 1
7. Dans la section **"Problème associé"**, sélectionnez le problème créé dans le menu déroulant
8. Cliquez pour lier

**Résultat attendu :**
- ✅ L'incident est lié au problème
- ✅ Dans la section **"Problème associé"**, le problème apparaît avec :
  - Le titre du problème
  - Le statut du problème
  - Un bouton "Voir le problème"
  - Un bouton "Délier" (pour DSI/Technicien)

**Vérification :**
- Allez dans **"Problèmes"** → Détails du problème créé
- Dans la section **"Incidents liés"**, vous devriez voir l'incident créé à l'étape 1

---

### **Étape 7 : Résoudre le problème (DSI/Technicien)**

**Action :**
1. Toujours en tant que **DSI** ou **Technicien**
2. Allez dans **"Problèmes"** → Détails du problème créé à l'étape 6
3. Changez le statut du problème de **"Nouveau"** à **"Résolu"**
4. Cliquez sur **"Enregistrer"**

**Résultat attendu :**
- ✅ Le problème passe au statut **"Résolu"**
- ✅ **AUTOMATIQUEMENT**, tous les incidents liés passent au statut **"Résolu"**
- ✅ Un commentaire automatique est ajouté à chaque incident : "Résolu automatiquement via le problème : [Titre du problème]"
- ✅ Un audit log est créé pour chaque incident : "AUTO_RESOLVED"

**Vérification :**
1. Allez dans les détails de l'incident créé à l'étape 1
2. Vérifiez que :
   - Le statut est maintenant **"Résolu"**
   - Dans les commentaires, il y a un commentaire automatique
   - Dans l'historique, il y a une entrée "Résolu automatiquement"

---

### **Étape 8 : Vérifier l'historique complet (User)**

**Action :**
1. Déconnectez-vous et connectez-vous en tant qu'**User**
2. Allez dans **"Mes Incidents"** → Détails de l'incident
3. Descendez jusqu'à la section **"Historique"**

**Résultat attendu :**
- ✅ Vous devriez voir une timeline complète avec :
  1. "Incident créé" (par vous)
  2. "Commentaire ajouté" (votre commentaire)
  3. "Incident assigné" (par DSI)
  4. "Statut modifié" (par Technicien)
  5. "Résolu automatiquement" (système)

**Vérification :**
- Chaque entrée doit avoir :
  - Une icône appropriée
  - Le nom de l'utilisateur qui a fait l'action
  - La date et l'heure
  - Les détails de l'action

---

### **Étape 9 : Tester les SLA (DSI)**

**Action :**
1. Connectez-vous en tant que **DSI**
2. Créez un nouvel incident avec priorité **"Critique"**
3. Allez dans les détails de l'incident
4. Vérifiez l'affichage du SLA (si implémenté dans l'interface)

**Résultat attendu :**
- ✅ Par défaut, les SLA sont configurés ainsi :
  - **Critique** : 2 heures
  - **Haute** : 4 heures
  - **Moyenne** : 24 heures
  - **Basse** : 72 heures

**Note :** L'affichage SLA dans l'interface n'est pas encore complètement implémenté, mais le backend est prêt.

---

## 🔍 Points de Vérification Importants

### **1. Commentaires**
- ✅ Les commentaires apparaissent avec le nom de l'auteur
- ✅ Les commentaires internes ont un badge "Interne"
- ✅ Les commentaires internes ne sont pas visibles par les Users
- ✅ Les commentaires sont triés du plus récent au plus ancien

### **2. Historique**
- ✅ Toutes les actions sont enregistrées
- ✅ L'historique est chronologique (du plus récent au plus ancien)
- ✅ Chaque action a une icône appropriée
- ✅ Les détails de chaque action sont affichés

### **3. Liaison Problèmes**
- ✅ Un incident peut être lié à un problème
- ✅ Le problème apparaît dans les détails de l'incident
- ✅ L'incident apparaît dans les détails du problème
- ✅ Seuls DSI/Technicien peuvent lier/délier

### **4. Résolution Automatique**
- ✅ Quand un problème est résolu, les incidents liés sont automatiquement résolus
- ✅ Un commentaire automatique est ajouté
- ✅ Un audit log est créé

### **5. Pièces Jointes**
- ⚠️ **Note** : L'upload de fichiers nécessite un endpoint `/api/upload` qui n'est pas encore créé
- ✅ L'interface est prête
- ✅ La table et les routes backend sont créées

---

## 🐛 Problèmes Potentiels et Solutions

### **Problème 1 : Les commentaires ne s'affichent pas**
**Solution :**
- Vérifiez que la migration `0000_silky_sandman.sql` a créé la table `comments`
- Vérifiez les permissions : vous devez être le créateur, l'assigné, DSI ou Admin

### **Problème 2 : L'historique est vide**
**Solution :**
- Vérifiez que la table `auditLogs` existe
- Vérifiez que les actions créent bien des audit logs (voir `createAuditLog` dans le code)

### **Problème 3 : La résolution automatique ne fonctionne pas**
**Solution :**
- Vérifiez que le problème est bien lié à l'incident
- Vérifiez que le statut du problème passe bien à "resolved" ou "closed"
- Vérifiez les logs du serveur pour voir s'il y a des erreurs

### **Problème 4 : Les pièces jointes ne fonctionnent pas**
**Solution :**
- C'est normal ! L'endpoint `/api/upload` n'est pas encore créé
- Pour tester, vous devrez créer cet endpoint ou utiliser un service de stockage cloud

---

## 📝 Checklist de Test

Cochez chaque étape après l'avoir testée :

- [ ] Étape 1 : Créer un incident (User)
- [ ] Étape 2 : Ajouter un commentaire (User)
- [ ] Étape 3 : Assigner l'incident (DSI)
- [ ] Étape 4 : Ajouter un commentaire interne (Technicien)
- [ ] Étape 5 : Changer le statut (Technicien)
- [ ] Étape 6 : Lier l'incident à un problème (DSI)
- [ ] Étape 7 : Résoudre le problème (DSI/Technicien)
- [ ] Étape 8 : Vérifier l'historique complet (User)
- [ ] Étape 9 : Tester les SLA (DSI)

---

## 🎯 Exemple de Scénario Complet

**Contexte :** Un utilisateur signale un problème de réseau qui affecte plusieurs personnes.

1. **User1** crée un incident : "Pas de connexion internet - Bureau 101"
2. **User1** ajoute un commentaire : "Le problème a commencé ce matin à 9h"
3. **DSI** assigne l'incident à **Technicien1**
4. **Technicien1** ajoute un commentaire interne : "Je vais vérifier le switch réseau"
5. **Technicien1** change le statut à "En cours"
6. **DSI** crée un problème : "Panne réseau - Bâtiment A"
7. **DSI** lie l'incident au problème
8. **User2** crée un incident similaire : "Pas de connexion internet - Bureau 205"
9. **DSI** lie aussi cet incident au problème
10. **Technicien1** résout le problème (switch remplacé)
11. **Résultat** : Les 2 incidents sont automatiquement résolus avec un commentaire automatique

---

## 💡 Conseils

1. **Testez avec plusieurs utilisateurs** : Ouvrez plusieurs onglets de navigateur avec des comptes différents
2. **Vérifiez les permissions** : Assurez-vous que chaque rôle peut faire ce qu'il doit faire
3. **Vérifiez l'historique** : Après chaque action, vérifiez que l'historique est mis à jour
4. **Testez les cas limites** : Que se passe-t-il si vous essayez de faire quelque chose sans permission ?

---

## 📞 Support

Si vous rencontrez des problèmes :
1. Vérifiez les logs du serveur backend
2. Vérifiez la console du navigateur (F12)
3. Vérifiez que toutes les migrations SQL ont été appliquées
4. Vérifiez que les tables existent dans la base de données

---

**Bon test ! 🚀**





























