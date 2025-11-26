# Configuration de la Base de Données

## Problème : Erreur "SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string"

Cette erreur indique que la variable d'environnement `DATABASE_URL` n'est pas correctement configurée.

## Solution

### Étape 1 : Créer le fichier `.env.local`

Créez un fichier `.env.local` à la racine du projet (`gestion_incidents_app/.env.local`) avec le contenu suivant :

```env
# Base de Données PostgreSQL
DATABASE_URL=postgresql://username:password@localhost:5432/incidents_db
```

### Étape 2 : Remplacer les valeurs

Remplacez les valeurs suivantes dans `DATABASE_URL` :

- **username** : Votre nom d'utilisateur PostgreSQL (généralement `postgres`)
- **password** : Votre mot de passe PostgreSQL
- **localhost** : L'adresse de votre serveur PostgreSQL (généralement `localhost`)
- **5432** : Le port PostgreSQL (généralement `5432`)
- **incidents_db** : Le nom de votre base de données

### Exemples

#### Exemple 1 : Configuration locale standard
```env
DATABASE_URL=postgresql://postgres:monmotdepasse@localhost:5432/incidents_db
```

#### Exemple 2 : Sans mot de passe (non recommandé en production)
```env
DATABASE_URL=postgresql://postgres@localhost:5432/incidents_db
```

#### Exemple 3 : Serveur distant
```env
DATABASE_URL=postgresql://user:password@192.168.1.100:5432/incidents_db
```

#### Exemple 4 : Avec SSL (production)
```env
DATABASE_URL=postgresql://user:password@host:5432/incidents_db?sslmode=require
```

### Étape 3 : Vérifier la connexion

Testez la connexion avec :

```bash
# Dans le répertoire du projet
cd gestion_incidents_app

# Tester le script
node scripts/setup-user.js
```

Si tout fonctionne, vous devriez voir :
```
✅ Utilisateur créé/mis à jour avec succès!
```

## Vérification de la Base de Données

### Vérifier que la base de données existe

```sql
-- Se connecter à PostgreSQL
psql -U postgres

-- Lister les bases de données
\l

-- Se connecter à votre base de données
\c incidents_db

-- Vérifier que la table users existe
\dt users
```

### Créer la base de données si elle n'existe pas

```sql
-- Se connecter à PostgreSQL
psql -U postgres

-- Créer la base de données
CREATE DATABASE incidents_db;

-- Se connecter à la nouvelle base de données
\c incidents_db
```

## Dépannage

### Erreur : "database does not exist"

La base de données `incidents_db` n'existe pas. Créez-la avec la commande SQL ci-dessus.

### Erreur : "password authentication failed"

Le mot de passe est incorrect. Vérifiez votre mot de passe PostgreSQL.

### Erreur : "connection refused"

PostgreSQL n'est pas démarré ou le port est incorrect. Vérifiez que PostgreSQL est en cours d'exécution.

### Erreur : "role does not exist"

L'utilisateur PostgreSQL n'existe pas. Créez-le ou utilisez un utilisateur existant.

## Configuration Alternative : Fichier .env

Si vous préférez utiliser un fichier `.env` au lieu de `.env.local`, créez simplement `.env` avec le même contenu. Le fichier `.env.local` a la priorité sur `.env`.

## Sécurité

⚠️ **Important** : Ne commitez jamais le fichier `.env.local` dans Git. Il contient des informations sensibles (mots de passe).

Le fichier `.env.example` peut être committé comme modèle.

































