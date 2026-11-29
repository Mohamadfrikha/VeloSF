# VéloSF Platform — Backend API

Plateforme intelligente de location de vélos et de gestion de flotte pour la ville de Sfax (**CycloSfaxcity**).

---

## 📌 Présentation du Projet

**VéloSF** est un système d'information complet pour la gestion du parc de vélos en libre-service à Sfax. La solution dessert 4 types d'acteurs clés :

1. **Responsable du parc** : Gestion des stations, fournisseurs, types de vélos, acquisition et renouvellement du parc, planification des réparations d'atelier, calcul des mouvements et édition des itinéraires et ordres de mission de rééquilibrage.
2. **Technicien de maintenance & logistique** : Contrôle journalier des vélos en station, déclenchement des réclamations de panne, exécution et clôture des réparations, consultation des ordres de mission assignés, redistribution des vélos (stations pleines ➔ stations vides) et rapatriement des vélos en panne à l'aide des camions de flotte.
3. **Abonné** : Adhésion annuelle, retrait d'un vélo disponible par carte d'adhésion et code secret, utilisation libre, et restitution à la station la plus proche de la destination.
4. **Utilisateur occasionnel** : Demande de carte de courte durée (frais d'exploitation + garantie/caution), location d'un vélo disponible, restitution à destination avec remboursement automatique de la caution.

---

## 🛠️ Stack Technologique

| Composant | Technologie | Description |
| :--- | :--- | :--- |
| **Framework API** | **FastAPI** (v0.163+) | Framework Python asynchrone haute performance |
| **Langage** | **Python 3.11+** | Backend REST API |
| **ORM & Modélisation** | **SQLModel & SQLAlchemy** | Modèles orientés objet & requêtage SQL asynchrone |
| **Pilote Base de données** | **asyncpg** | Driver asynchrone pour PostgreSQL |
| **Base de Données** | **PostgreSQL 16** | Base relationnelle transactionnelle (Docker) |
| **Gestion des Migrations** | **Alembic** | Versioning et migration du schéma de base de données |
| **Authentification & Rôles** | **Keycloak 25.0 & python-jose** | OpenID Connect, OAuth2 et validation JWT |
| **Gestionnaire de Packages** | **uv** | Outil ultra-rapide de gestion d'environnement virtuel Python |
| **Tests Automatisés** | **Pytest & pytest-asyncio** | Tests unitaires des services et tests d'intégration des endpoints API |
| **Conteneurs** | **Docker & Docker Compose** | Orchestration locale PostgreSQL & Keycloak |

---

## 🏛️ Architecture du Projet

Le backend adopte une architecture modulaire en couches strictes :

```text
backend/
├── src/
│   ├── main.py                  # Point d'entrée FastAPI & inclusion des routes
│   ├── config/
│   │   ├── database.py          # Moteur asynchrone & Session SQLAlchemy
│   │   ├── keycloak.py          # Configuration OIDC & Realm Keycloak
│   │   └── cors.py              # Middleware CORS
│   ├── core/
│   │   └── auth.py              # Décodage JWT & dépendance require_roles()
│   ├── integrations/
│   │   └── keycloak/            # Synchronisation Admin Keycloak (techniciens)
│   ├── models/                  # Modèles de données SQLModel (tables PostgreSQL)
│   │   ├── station.py
│   │   ├── fournisseur.py
│   │   ├── type_velo.py
│   │   ├── velo.py
│   │   ├── utilisateur.py
│   │   ├── carte_abonnement.py
│   │   ├── location.py
│   │   ├── paiement.py
│   │   ├── reclamation.py
│   │   ├── reparation.py
│   │   ├── camion.py
│   │   ├── itineraire.py
│   │   ├── mission.py
│   │   ├── etape_mission.py
│   │   └── transfert_velo.py
│   ├── schemas/                 # Schémas de validation Pydantic (Create, Update, Read)
│   ├── services/                # Logique métier & accès aux données
│   ├── controllers/             # Contrôles de validation, gestion des erreurs HTTP
│   └── routes/                  # Contrôleurs d'API REST (endpoints sécurisés)
├── tests/
│   ├── conftest.py              # Fixtures Pytest, DB de test in-memory, clients Keycloak
│   ├── unit/                    # 16 tests unitaires sur tous les services
│   └── integration/             # 16 tests d'intégration API & matrice de permissions
├── alembic/                     # Migrations de schéma
├── scripts/
│   └── seed.sql                 # Données de test initiales Sfax
├── pyproject.toml               # Dépendances du projet
└── docker-compose.yml           # Déploiement PostgreSQL & Keycloak
```

---

## 🔐 Matrice des Rôles & Autorisations (Keycloak)

Le système implémente le contrôle d'accès basé sur les rôles (RBAC) conforme aux spécifications :

| Ressource | Endpoint | RESPONSABLE | TECHNICIEN | ABONNE | UTILISATEUR_OCCASIONNEL |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Stations** | `POST/PUT/DELETE /api/stations` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/stations` | ✅ | ✅ | ✅ | ✅ |
| **Fournisseurs** | `/api/fournisseurs` | ✅ | ❌ | ❌ | ❌ |
| **Types Vélos** | `POST/PUT/DELETE /api/types-velos` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/types-velos` | ✅ | ✅ | ✅ | ✅ |
| **Vélos** | `POST/PUT/DELETE /api/velos` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/velos` | ✅ | ✅ | ✅ | ✅ |
| **Réclamations** | `POST /api/reclamations` (déclarer panne) | ✅ | ✅ | ❌ | ❌ |
| | `GET /api/reclamations` | ✅ | ✅ | ❌ | ❌ |
| **Réparations** | `POST /api/reparations` (planifier) | ✅ | ❌ | ❌ | ❌ |
| | `PUT /api/reparations/{id}` (exécuter/terminer) | ✅ | ✅ | ❌ | ❌ |
| | `GET /api/reparations` | ✅ | ✅ | ❌ | ❌ |
| **Cartes** | `POST /api/cartes/temporaire` | ✅ | ✅ | ✅ | ✅ *(Public)* |
| | `POST/PUT /api/cartes` (abonnements) | ✅ | ❌ | ❌ | ❌ |
| **Locations** | `POST /api/locations` (emprunter vélo) | ✅ | ❌ | ✅ | ✅ |
| | `PATCH /api/locations/{id}/retour` | ✅ | ✅ | ✅ | ✅ |
| | `GET /api/locations/mouvements` (flux) | ✅ | ❌ | ❌ | ❌ |
| **Paiements** | `POST /api/paiements/rembourser-caution` | ✅ | ❌ | ❌ | ❌ |
| **Itinéraires** | `POST/PUT/DELETE /api/itineraires` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/itineraires` | ✅ | ✅ | ❌ | ❌ |
| **Camions** | `POST/PUT/DELETE /api/camions` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/camions` | ✅ | ✅ | ❌ | ❌ |
| **Missions** | `POST/DELETE /api/missions` | ✅ | ❌ | ❌ | ❌ |
| | `GET /api/missions/mes-missions` | ✅ | ✅ | ❌ | ❌ |
| | `PUT /api/missions/{id}` | ✅ | ✅ | ❌ | ❌ |
| **Transferts**| `POST /api/transferts-velos` | ✅ | ✅ | ❌ | ❌ |

---

## 🚀 Guide de Démarrage

### 1. Prérequis
- Python 3.11+
- [uv](https://docs.astral.sh/uv/) installé
- Docker & Docker Compose

### 2. Démarrer les services Docker (PostgreSQL & Keycloak)

Depuis la racine du projet :

```bash
docker compose up -d
```

Vérifier l'état des conteneurs :
```bash
docker compose ps
```
- PostgreSQL : port `5432`
- Keycloak : port `4000` (console admin : `admin` / `admin`)

### 3. Installer les dépendances du Backend

Naviguer dans le dossier `backend` :

```bash
cd backend
uv sync
```

### 4. Configuration de l'environnement (`.env`)

Vérifier la présence du fichier `backend/.env` :

```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/velosf
KEYCLOAK_URL=http://localhost:4000
KEYCLOAK_REALM=velosf
KEYCLOAK_CLIENT_ID=velosf-web
KEYCLOAK_ADMIN_CLIENT_ID=admin-cli
KEYCLOAK_ADMIN_CLIENT_SECRET=admin

# Optionnel
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
PASSWORD_RESET_REDIRECT_URI=http://localhost:3000/login
AUTH_DEV_TOKENS_ENABLED=false
```

Le fichier `.env` est chargé automatiquement au démarrage (`python-dotenv`).

**Sécurité de l'authentification**

- Toute route protégée exige un access token Keycloak valide (signature RS256, expiration, émetteur du realm, `typ=Bearer`, client autorisé). Jeton absent, invalide ou expiré : réponse **401** avec l'en-tête `WWW-Authenticate`.
- Un abonné ou un utilisateur occasionnel n'accède qu'à ses propres cartes, locations et paiements (`/api/cartes/mes-cartes`, `/api/locations/mes-locations`) ; le personnel accède à tout.
- Les jetons factices `test-*` / `demo-*` sont **refusés** sauf si `AUTH_DEV_TOKENS_ENABLED=true` (développement local uniquement). Les tests Pytest n'en ont pas besoin : ils remplacent la dépendance `get_current_user`.
- L'inscription avec mot de passe (`POST /api/utilisateurs/inscription`) et le mot de passe oublié (`POST /api/utilisateurs/mot-de-passe-oublie`) utilisent le client d'administration Keycloak : `KEYCLOAK_ADMIN_CLIENT_SECRET` doit être valide (rôles `manage-users` et `view-users`), et le serveur SMTP du realm doit être configuré pour l'envoi d'emails.
- En développement, `docker compose up -d` démarre aussi **Mailpit** (SMTP de test) : les emails envoyés par Keycloak s'affichent sur http://localhost:8025. Dans la console Keycloak, *Realm settings → Email* : hôte `mailpit`, port `1025`, expéditeur `noreply@velosf.tn`, sans SSL/StartTLS ni authentification.

### 5. Appliquer les migrations de base de données

```bash
uv run alembic upgrade head
```

### 6. Charger les données initiales de test

Depuis le dossier `backend` :

```powershell
Get-Content .\scripts\seed.sql -Raw | docker exec -i velosf-postgres psql -U postgres -d velosf
```

---

## 🧪 Exécution des Tests Automatisés

Le backend inclut une suite complète de **32 tests** (16 tests unitaires et 16 tests d'intégration API avec validation de la matrice de sécurité) :

### Lancer tous les tests :
```powershell
uv run python -m pytest tests -v
```

### Lancer uniquement les tests unitaires :
```powershell
uv run python -m pytest tests\unit -v
```

### Lancer uniquement les tests d'intégration :
```powershell
uv run python -m pytest tests\integration -v
```

### Tester spécifiquement la matrice de sécurité des 4 rôles :
```powershell
uv run python -m pytest tests\integration\test_roles_keycloak_api.py -v
```

---

## 🌐 Démarrage du Serveur FastAPI

Pour lancer le serveur de développement avec rechargement automatique :

```powershell
uv run uvicorn src.main:app --reload --port 8000
```

### Accès à la documentation interactive :
- **Swagger UI** : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc** : [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
- **Spécification OpenAPI JSON** : [http://127.0.0.1:8000/openapi.json](http://127.0.0.1:8000/openapi.json)

---

## 📝 Résumé des Endpoints Principaux

### 🚲 Vélos & Stations
- `GET /api/stations/` : Liste de toutes les stations
- `POST /api/stations/` : Création de station (*Responsable*)
- `GET /api/velos/` : Liste des vélos (filtrage par statut, type, station)
- `POST /api/velos/` : Acquisition d'un nouveau vélo (*Responsable*)
- `POST /api/fournisseurs/` : Enregistrement d'un fournisseur (*Responsable*)

### 🔧 Maintenance & Réclamations
- `POST /api/reclamations/` : Déclarer un vélo en panne (*Technicien/Responsable*)
- `POST /api/reparations/` : Planifier une intervention (*Responsable*)
- `PUT /api/reparations/{id}` : Mettre à jour / clore la réparation (*Technicien*)

### 💳 Cartes & Locations
- `POST /api/cartes/temporaire` : Demande de carte courte durée avec calcul caution + frais
- `POST /api/locations/` : Retrait d'un vélo disponible (associé à la carte)
- `PATCH /api/locations/{id}/retour` : Restitution en station d'arrivée & remboursement caution

### 🚚 Logistique, Itinéraires & Missions
- `GET /api/locations/mouvements` : Statistiques de flux des stations (*Responsable*)
- `POST /api/itineraires/` : Planification d'un itinéraire de collecte/dépôt (*Responsable*)
- `POST /api/missions/` : Création d'un ordre de mission avec étapes (*Responsable*)
- `GET /api/missions/mes-missions` : Missions assignées au technicien connecté (*Technicien*)
- `POST /api/transferts-velos/` : Enregistrement du déplacement de vélos (*Technicien*)
