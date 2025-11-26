# Créer un Utilisateur DSI

## Méthode Simple (Recommandée)

Utilisez le script `update-user-password.js` pour créer ou mettre à jour un utilisateur avec le rôle DSI :

```bash
cd gestion_incidents_app
node scripts/update-user-password.js dsi@example.com dsi123 dsi
```

Cela va :
- Créer l'utilisateur `dsi@example.com` s'il n'existe pas
- Définir le mot de passe à `dsi123`
- Définir le rôle à `dsi`
- Rediriger vers `/dsi-dashboard` après connexion

## Identifiants de Connexion DSI

Après avoir exécuté le script, vous pouvez vous connecter avec :

- **Email** : `dsi@example.com`
- **Mot de passe** : `dsi123`
- **Redirection** : `/dsi-dashboard` (Tableau de Bord DSI)

## Créer un Utilisateur DSI Personnalisé

Si vous voulez créer un utilisateur DSI avec un email différent :

```bash
node scripts/update-user-password.js votre.email@exemple.com VotreMotDePasse dsi
```

## Vérifier les Utilisateurs

Pour voir tous les utilisateurs et leurs rôles :

```bash
node scripts/list-users.js
```

## Permissions DSI

L'utilisateur DSI peut :
- ✅ Voir tous les incidents
- ✅ Assigner un incident à un technicien
- ✅ Consulter les KPI avec le temps de résolution calculé
- ✅ Gérer les incidents

































