# Gestion des Utilisateurs - Guide

Ce guide explique comment gérer les utilisateurs et leurs rôles dans l'application de gestion d'incidents.

## 📋 Scripts Disponibles

### 1. Lister tous les utilisateurs

```bash
node scripts/list-users.js
```

Affiche tous les utilisateurs avec leurs informations (email, nom, rôle, statut du mot de passe, etc.)

### 2. Créer les utilisateurs par défaut

```bash
node scripts/setup-users.js
```

Crée automatiquement 3 utilisateurs avec les rôles appropriés :
- **Utilisateur** (user@example.com) - Rôle: `user`
- **DSI Manager** (dsi@example.com) - Rôle: `dsi`
- **Technicien Support** (technician@example.com) - Rôle: `technician`

### 3. Mettre à jour un utilisateur existant

```bash
# Mettre à jour uniquement le mot de passe
node scripts/update-user-password.js <email_ou_nom> <nouveau_mot_de_passe>

# Mettre à jour le mot de passe ET le rôle
node scripts/update-user-password.js <email_ou_nom> <nouveau_mot_de_passe> <role>
```

**Exemples :**
```bash
# Mettre à jour le mot de passe
node scripts/update-user-password.js fatougueyendong07@gmail.com MonNouveauMotDePasse

# Mettre à jour le mot de passe et définir le rôle "user"
node scripts/update-user-password.js fatougueyendong07@gmail.com MonNouveauMotDePasse user

# Mettre à jour le mot de passe et définir le rôle "dsi"
node scripts/update-user-password.js fatougueyendong07@gmail.com MonNouveauMotDePasse dsi
```

### 4. Créer un administrateur

```bash
node scripts/create-admin.js <password> "Prénom Nom" email@exemple.com [openId]
```

## 🔐 Rôles Disponibles

### 1. **USER** (`user`)
**Permissions :**
- ✅ Créer un incident (matériel ou applicatif)
- ✅ Voir ses propres incidents
- ✅ Valider la résolution après traitement par le technicien

**Redirection après login :** `/my-incidents`

### 2. **DSI** (`dsi`)
**Permissions :**
- ✅ Voir tous les incidents
- ✅ Assigner un incident à un technicien
- ✅ Consulter les KPI avec le temps de résolution calculé
- ✅ Gérer les incidents

**Redirection après login :** `/dsi-dashboard`

### 3. **TECHNICIAN** (`technician`)
**Permissions :**
- ✅ Voir les incidents qui lui sont assignés
- ✅ Traiter l'incident
- ✅ Résoudre l'incident

**Redirection après login :** `/dashboard`

### 4. **ADMIN** (`admin`)
**Permissions :**
- ✅ Toutes les permissions (DSI + Technicien + User)
- ✅ Gestion complète du système

**Redirection après login :** `/dsi-dashboard`

## 🔄 Workflow des Incidents

```
1. UTILISATEUR
   └─> Crée un incident (matériel ou applicatif)
       └─> Statut: "open"

2. DSI
   └─> Voit l'incident
       └─> Assigne l'incident à un TECHNICIEN
           └─> Statut: "assigned"

3. TECHNICIEN
   └─> Voit l'incident assigné
       └─> Traite l'incident
           └─> Statut: "in_progress"
       └─> Résout l'incident
           └─> Statut: "resolved"

4. UTILISATEUR
   └─> Valide la résolution
       └─> Statut: "validated"

5. DSI
   └─> Consulte les KPI
       └─> Temps de résolution calculé automatiquement
       └─> Clôture l'incident (optionnel)
           └─> Statut: "closed"
```

## 📝 Exemples d'Utilisation

### Scénario 1 : Configuration initiale

```bash
# 1. Créer les utilisateurs par défaut
node scripts/setup-users.js

# 2. Vérifier les utilisateurs créés
node scripts/list-users.js
```

### Scénario 2 : Configurer un utilisateur existant

```bash
# 1. Lister les utilisateurs pour trouver l'email
node scripts/list-users.js

# 2. Mettre à jour l'utilisateur avec le rôle "user"
node scripts/update-user-password.js fatougueyendong07@gmail.com MonMotDePasse123 user

# 3. Vérifier la mise à jour
node scripts/list-users.js
```

### Scénario 3 : Créer un DSI personnalisé

```bash
# Créer un utilisateur DSI avec un email personnalisé
node scripts/create-admin.js MonMotDePasse "Jean Dupont" jean.dupont@entreprise.com

# Mettre à jour le rôle en DSI
node scripts/update-user-password.js jean.dupont@entreprise.com MonMotDePasse dsi
```

## 🔍 Vérification

Après chaque modification, vous pouvez vérifier :

1. **Lister les utilisateurs :**
   ```bash
   node scripts/list-users.js
   ```

2. **Tester la connexion :**
   - Aller sur `/login`
   - Se connecter avec l'email et le mot de passe
   - Vérifier la redirection vers la bonne page selon le rôle

## ⚠️ Notes Importantes

- Les mots de passe sont hashés avec bcrypt (10 rounds)
- Les rôles sont stockés dans la colonne `role` de la table `users`
- Les redirections après login sont automatiques selon le rôle
- Un utilisateur peut se connecter avec son **email** ou son **nom** (identifier)

## 🆘 Dépannage

### L'utilisateur ne peut pas se connecter

1. Vérifier que le mot de passe est défini :
   ```bash
   node scripts/list-users.js
   ```
   Si "password_status" est "Non défini", mettre à jour le mot de passe.

2. Mettre à jour le mot de passe :
   ```bash
   node scripts/update-user-password.js <email> <nouveau_mot_de_passe>
   ```

### L'utilisateur est redirigé vers la mauvaise page

1. Vérifier le rôle de l'utilisateur :
   ```bash
   node scripts/list-users.js
   ```

2. Mettre à jour le rôle :
   ```bash
   node scripts/update-user-password.js <email> <mot_de_passe> <role>
   ```

































