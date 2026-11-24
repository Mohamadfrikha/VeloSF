# 🌐 VéloSF - Frontend Web

Application web moderne de gestion et supervision du réseau de vélopartage de la ville de Sfax (**VéloSF**).

Réalisée avec **React 18**, **Tailwind CSS**, **Axios** et **Vite**, conformément aux maquettes Figma du projet.

---

## 🏗️ Architecture Modulaire

```text
frontend_web/
├── public/
│   └── images/               # Logos, bannières et photos HD des vélos (Sport, City, E-Bike)
├── src/
│   ├── api/
│   │   ├── client.js         # Instance Axios configurée avec intercepteur d'authentification & JWT
│   │   └── endpoints.js      # Centralisation de toutes les URLs de l'API REST
│   ├── assets/
│   │   └── bikes/            # Assets visuels des vélos
│   ├── components/
│   │   ├── common/           # Navbar, Sidebar, Modal, StatusBadge, StatCard
│   │   ├── velos/            # VeloCard (avec photo HD), VeloModal (ajout/édition)
│   │   ├── stations/         # StationCard (jauges de capacité), StationModal
│   │   ├── reparations/      # ReparationModal (maintenance atelier)
│   │   └── missions/         # MissionModal (tournées camion & rééquilibrage)
│   ├── context/
│   │   └── AuthContext.jsx   # Gestion de session & sélecteur de rôle instantané (RESPONSABLE, TECHNICIEN, ABONNE, OCCASIONNEL)
│   ├── pages/
│   │   ├── DashboardPage.jsx # Tableau de bord avec statistiques en direct et graphismes Sfax
│   │   ├── VelosPage.jsx     # Galerie & tableau des vélos avec photos, filtres par station/état et location
│   │   ├── StationsPage.jsx  # Bornes de Sfax, capacités et disponibilités
│   │   ├── LocationsPage.jsx # Suivi des trajets actifs et restitution de vélos
│   │   ├── ReparationsPage.jsx # Ordres de travail maintenance et diagnostics
│   │   ├── MissionsPage.jsx  # Régulation de la flotte par camion
│   │   └── CartesPage.jsx    # Cartes numériques NFC, solde et rechargement
│   ├── services/             # Couche service CRUD (veloService, stationService, locationService, ...)
│   └── utils/
│       ├── constants.js      # États, rôles Keycloak et mappage des photos
│       └── formatters.js     # Formatage TND (Dinar Tunisien), dates et durées
```

---

## 🚀 Démarrage Rapide

### Prérequis
- Node.js >= 18
- Backend FastAPI démarré sur `http://127.0.0.1:8000`

### Installation des dépendances
```bash
npm install
```

### Lancement en mode développement
```bash
npm run dev
```
L'application est accessible sur `http://localhost:3000`.

### Build de production
```bash
npm run build
```
Le livrable optimisé est généré dans le dossier `dist/`.

---

## 🎨 Fonctionnalités Clés & Améliorations Design
- **Affichage Réaliste des Vélos** : Chaque vélo présente sa photo dédiée (VTT Sport, Vélo de ville avec panier, E-Bike urbain, Classique).
- **Sélecteur de Rôle Instantané** : Permet de tester facilement les 4 profils utilisateurs (`RESPONSABLE`, `TECHNICIEN`, `ABONNE`, `UTILISATEUR_OCCASIONNEL`) sans se déconnecter.
- **Workflow de Location & Restitution** : Déverrouillage d'un vélo depuis la carte ou la grille, calcul du coût et restitution dans n'importe quelle station de Sfax.
- **Suivi de Maintenance** : Diagnostic, estimation des coûts et changement d'état des vélos en panne.
- **Régulation par Camion** : Affectation des camions et itinéraires pour le rééquilibrage de la flotte.
