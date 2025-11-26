# Application de Gestion d'Incidents - TODO

## Phase 1: Architecture et Conception
- [x] Définir le schéma de base de données complet (incidents, utilisateurs, historique, commentaires)
- [x] Concevoir les modèles de données (Incident, User, Assignment, Resolution)
- [x] Documenter l'architecture système et les flux de travail

## Phase 2: Backend - Modèle de Données et API
- [x] Créer les tables Drizzle (incidents, assignments, comments, resolutions)
- [x] Implémenter les query helpers dans server/db.ts
- [x] Créer les procédures tRPC pour la gestion des incidents
- [x] Implémenter la logique de calcul du temps de résolution
- [x] Ajouter les rôles et permissions (user, dsi, technician, admin)

## Phase 3: Backend - Notifications et Alertes
- [ ] Implémenter le système de notification pour les alertes DSI
- [ ] Créer les endpoints de notification pour les changements d'état
- [x] Ajouter les logs d'audit pour chaque action

## Phase 4: Frontend - Layout et Navigation
- [x] Configurer le DashboardLayout avec navigation appropriée
- [x] Créer les pages principales (Home, Dashboard, Incidents)
- [x] Implémenter la navigation basée sur les rôles

## Phase 5: Frontend - Soumission d'Incidents
- [x] Créer le formulaire de soumission d'incident (matériel/applicatif)
- [x] Implémenter la validation du formulaire
- [x] Ajouter la confirmation de soumission et le numéro de ticket

## Phase 6: Frontend - Gestion DSI
- [ ] Créer le tableau de bord DSI avec liste des incidents
- [ ] Implémenter la réaffectation aux techniciens
- [ ] Ajouter les filtres et la recherche
- [ ] Créer la vue détaillée de l'incident

## Phase 7: Frontend - Suivi Utilisateur
- [x] Créer la page de suivi des incidents pour l'utilisateur
- [ ] Implémenter la validation de résolution par l'utilisateur
- [ ] Ajouter l'historique et les commentaires

## Phase 8: Frontend - Tableau de Bord et Indicateurs
- [ ] Créer le dashboard avec les KPI (temps moyen de résolution, incidents ouverts, etc.)
- [ ] Implémenter les graphiques de performance
- [ ] Ajouter les filtres temporels

## Phase 9: Frontend - Gestion des Commentaires
- [ ] Créer le système de commentaires pour les incidents
- [ ] Implémenter les notifications de commentaires
- [ ] Ajouter les pièces jointes (optionnel)

## Phase 10: Tests et Optimisation
- [ ] Tester les flux complets (soumission → attribution → résolution → validation)
- [ ] Optimiser les performances des requêtes
- [ ] Vérifier la sécurité et les permissions

## Phase 11: Documentation et Déploiement
- [x] Documenter l'installation et les dépendances
- [ ] Créer un guide utilisateur
- [ ] Préparer le projet pour le déploiement
