# Guide d'Installation - Application de Gestion d'Incidents DSI

## 1. Prérequis Système

Avant de commencer, assurez-vous d'avoir les éléments suivants installés sur votre système :

- **Node.js** : Version 18.x ou supérieure ([https://nodejs.org/](https://nodejs.org/))
- **pnpm** : Gestionnaire de paquets performant ([https://pnpm.io/](https://pnpm.io/))
- **MySQL** : Version 8.0 ou supérieure, ou TiDB compatible ([https://www.mysql.com/](https://www.mysql.com/))
- **Git** : Pour le contrôle de version ([https://git-scm.com/](https://git-scm.com/))

### Vérification des Prérequis

```bash
# Vérifier Node.js
node --version

# Vérifier pnpm
pnpm --version

# Vérifier MySQL
mysql --version
```

---

## 2. Installation Locale

### Étape 1 : Cloner ou Extraire le Projet

Si vous avez reçu le projet sous forme de fichier ZIP :

```bash
# Extraire l'archive
unzip gestion_incidents_app.zip

# Naviguer dans le répertoire du projet
cd gestion_incidents_app
```

### Étape 2 : Installer les Dépendances

```bash
# Installer toutes les dépendances du projet
pnpm install
```

### Étape 3 : Configurer les Variables d'Environnement

Créez un fichier `.env.local` à la racine du projet avec les variables suivantes :

```env
# Base de Données
DATABASE_URL=mysql://user:password@localhost:3306/incidents_db

# Authentification OAuth Manus
VITE_APP_ID=your_app_id_here
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://portal.manus.im
JWT_SECRET=your_jwt_secret_here

# Propriétaire de l'Application
OWNER_OPEN_ID=owner_open_id_here
OWNER_NAME=Your Name

# API Manus
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=your_api_key_here
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
VITE_FRONTEND_FORGE_API_KEY=your_frontend_api_key_here

# Titre et Logo de l'Application
VITE_APP_TITLE=Gestion d'Incidents DSI
VITE_APP_LOGO=/logo.svg

# Analytics (optionnel)
VITE_ANALYTICS_ENDPOINT=https://analytics.example.com
VITE_ANALYTICS_WEBSITE_ID=your_website_id
```

### Étape 4 : Créer la Base de Données

```bash
# Créer la base de données MySQL
mysql -u root -p -e "CREATE DATABASE incidents_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Ou si vous utilisez TiDB
tidb -u root -p -e "CREATE DATABASE incidents_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### Étape 5 : Exécuter les Migrations

```bash
# Générer et exécuter les migrations Drizzle
pnpm db:push
```

### Étape 6 : Démarrer le Serveur de Développement

```bash
# Démarrer le serveur de développement
pnpm dev
```

L'application sera accessible à `http://localhost:3000`.

---

## 3. Structure du Projet

```
gestion_incidents_app/
├── client/                    # Frontend React
│   ├── public/               # Ressources statiques
│   ├── src/
│   │   ├── components/       # Composants réutilisables
│   │   ├── pages/           # Pages de l'application
│   │   ├── contexts/        # Contextes React
│   │   ├── hooks/           # Hooks personnalisés
│   │   ├── lib/             # Utilitaires et librairies
│   │   ├── App.tsx          # Composant principal
│   │   ├── main.tsx         # Point d'entrée
│   │   └── index.css        # Styles globaux
│   ├── index.html           # Template HTML
│   └── vite.config.ts       # Configuration Vite
├── server/                   # Backend Express + tRPC
│   ├── _core/               # Code framework
│   ├── db.ts                # Helpers de base de données
│   ├── routers.ts           # Procédures tRPC
│   └── index.ts             # Point d'entrée serveur
├── drizzle/                 # Schéma et migrations
│   ├── schema.ts            # Définition des tables
│   └── migrations/          # Fichiers de migration
├── storage/                 # Helpers S3
├── shared/                  # Code partagé
├── package.json             # Dépendances du projet
├── tsconfig.json            # Configuration TypeScript
├── vite.config.ts           # Configuration Vite
├── drizzle.config.ts        # Configuration Drizzle
└── ARCHITECTURE.md          # Documentation de l'architecture
```

---

## 4. Dépendances Principales

### Frontend

| Paquet | Version | Description |
|--------|---------|-------------|
| `react` | ^19.0.0 | Framework UI |
| `react-dom` | ^19.0.0 | Rendu DOM React |
| `tailwindcss` | ^4.0.0 | Framework CSS utilitaire |
| `@trpc/react-query` | ^11.0.0 | Client tRPC avec React Query |
| `wouter` | ^3.0.0 | Routeur léger |
| `@radix-ui/*` | latest | Composants UI accessibles |
| `lucide-react` | latest | Icônes SVG |
| `zod` | ^3.0.0 | Validation de schémas |

### Backend

| Paquet | Version | Description |
|--------|---------|-------------|
| `express` | ^4.18.0 | Framework web |
| `@trpc/server` | ^11.0.0 | Serveur tRPC |
| `drizzle-orm` | ^0.28.0 | ORM TypeScript |
| `mysql2` | ^3.0.0 | Driver MySQL |
| `typescript` | ^5.0.0 | Langage TypeScript |
| `zod` | ^3.0.0 | Validation de schémas |

### Développement

| Paquet | Version | Description |
|--------|---------|-------------|
| `vite` | ^5.0.0 | Bundler et dev server |
| `drizzle-kit` | ^0.20.0 | Outils de migration |
| `tsx` | latest | Exécuteur TypeScript |

---

## 5. Scripts Disponibles

```bash
# Démarrer le serveur de développement
pnpm dev

# Construire pour la production
pnpm build

# Prévisualiser la build de production
pnpm preview

# Générer et exécuter les migrations
pnpm db:push

# Générer les migrations sans les exécuter
pnpm db:generate

# Ouvrir Drizzle Studio (UI pour la base de données)
pnpm db:studio

# Linter TypeScript
pnpm type-check

# Formater le code
pnpm format
```

---

## 6. Configuration de la Base de Données

### Schéma Initial

Le schéma initial inclut les tables suivantes :

- **users** : Utilisateurs de l'application
- **incidents** : Incidents signalés
- **assignments** : Attributions des incidents
- **resolutions** : Résolutions des incidents
- **comments** : Commentaires sur les incidents
- **audit_logs** : Logs d'audit des actions

### Créer des Utilisateurs de Test

```bash
# Accéder à Drizzle Studio
pnpm db:studio

# Ou utiliser MySQL directement
mysql -u root -p incidents_db

# Insérer un utilisateur de test
INSERT INTO users (openId, name, email, role, createdAt, updatedAt, lastSignedIn)
VALUES ('user123', 'John Doe', 'john@example.com', 'user', NOW(), NOW(), NOW());

INSERT INTO users (openId, name, email, role, createdAt, updatedAt, lastSignedIn)
VALUES ('dsi123', 'DSI Manager', 'dsi@example.com', 'dsi', NOW(), NOW(), NOW());

INSERT INTO users (openId, name, email, role, createdAt, updatedAt, lastSignedIn)
VALUES ('tech123', 'Technician', 'tech@example.com', 'technician', NOW(), NOW(), NOW());
```

---

## 7. Configuration OAuth Manus

### Enregistrer l'Application

1. Accédez au portail Manus ([https://portal.manus.im](https://portal.manus.im))
2. Créez une nouvelle application
3. Configurez les URLs de redirection :
   - `http://localhost:3000/api/oauth/callback` (développement)
   - `https://yourdomain.com/api/oauth/callback` (production)
4. Copiez l'ID d'application et la clé secrète
5. Mettez à jour le fichier `.env.local` avec ces valeurs

---

## 8. Déploiement en Production

### Préparation

```bash
# Construire l'application
pnpm build

# Vérifier la build
pnpm preview
```

### Déploiement sur Manus Platform

1. Créez un checkpoint du projet
2. Cliquez sur le bouton "Publish" dans l'interface de gestion
3. Configurez le domaine personnalisé (optionnel)
4. Attendez le déploiement

### Déploiement sur Serveur Personnalisé

#### Avec Docker

Créez un `Dockerfile` :

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copier les fichiers du projet
COPY . .

# Installer les dépendances
RUN pnpm install --frozen-lockfile

# Construire l'application
RUN pnpm build

# Exposer le port
EXPOSE 3000

# Démarrer l'application
CMD ["pnpm", "start"]
```

Construire et exécuter :

```bash
# Construire l'image Docker
docker build -t incidents-app .

# Exécuter le conteneur
docker run -p 3000:3000 \
  -e DATABASE_URL="mysql://user:password@db:3306/incidents_db" \
  -e VITE_APP_ID="your_app_id" \
  incidents-app
```

#### Avec PM2

```bash
# Installer PM2 globalement
npm install -g pm2

# Créer un fichier ecosystem.config.js
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'incidents-app',
    script: './dist/server/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      DATABASE_URL: 'mysql://user:password@localhost:3306/incidents_db'
    }
  }]
};
EOF

# Démarrer l'application
pm2 start ecosystem.config.js

# Sauvegarder la configuration
pm2 save

# Configurer le démarrage au boot
pm2 startup
```

---

## 9. Dépannage

### Erreur de Connexion à la Base de Données

```bash
# Vérifier que MySQL est en cours d'exécution
sudo systemctl status mysql

# Vérifier les credentials
mysql -u user -p -h localhost -e "SELECT 1;"

# Vérifier la variable DATABASE_URL
echo $DATABASE_URL
```

### Erreur OAuth

- Vérifiez que l'URL de redirection est correctement configurée
- Assurez-vous que `VITE_APP_ID` et `OAUTH_SERVER_URL` sont corrects
- Vérifiez que les cookies sont activés dans le navigateur

### Port 3000 Déjà Utilisé

```bash
# Trouver le processus utilisant le port 3000
lsof -i :3000

# Tuer le processus
kill -9 <PID>

# Ou utiliser un port différent
PORT=3001 pnpm dev
```

---

## 10. Support et Documentation

Pour plus d'informations :

- **Documentation Officielle** : [https://docs.manus.im](https://docs.manus.im)
- **tRPC Documentation** : [https://trpc.io](https://trpc.io)
- **Drizzle ORM** : [https://orm.drizzle.team](https://orm.drizzle.team)
- **React Documentation** : [https://react.dev](https://react.dev)
- **Tailwind CSS** : [https://tailwindcss.com](https://tailwindcss.com)

---

## 11. Checklist de Déploiement

- [ ] Variables d'environnement configurées
- [ ] Base de données créée et migrée
- [ ] Application OAuth Manus enregistrée
- [ ] Build de production testée localement
- [ ] Certificats SSL configurés (pour HTTPS)
- [ ] Sauvegardes de base de données configurées
- [ ] Monitoring et logs configurés
- [ ] Domaine personnalisé configuré (optionnel)
- [ ] Checkpoint créé avant le déploiement
- [ ] Application publiée via le bouton Publish

---

## 12. Conclusion

Vous êtes maintenant prêt à utiliser l'Application de Gestion d'Incidents DSI ! Pour toute question ou problème, consultez la documentation ou contactez le support.
