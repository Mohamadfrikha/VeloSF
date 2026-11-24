# VéloSF Platform — Smart Bicycle Rental & Fleet Management (Sfax)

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
VéloSF/
├── docker-compose.yml           # Déploiement PostgreSQL & Keycloak
├── README.md                    # Documentation générale du projet
└── backend/
    ├── src/
    │   ├── main.py              # Point d'entrée FastAPI & inclusion des routes
    │   ├── config/              # Configuration (Base de données, CORS, Keycloak)
    │   ├── core/auth.py         # Décodage JWT & dépendance require_roles()
    │   ├── integrations/        # Intégrations externes (Keycloak Admin)
    │   ├── models/              # Modèles SQLModel (15 tables PostgreSQL)
    │   ├── schemas/             # Schémas de validation Pydantic
    │   ├── services/            # Logique métier & accès aux données
    │   ├── controllers/         # Contrôleurs métier & gestion des erreurs
    │   └── routes/              # Contrôleurs API REST (endpoints sécurisés)
    ├── tests/
    │   ├── conftest.py          # Fixtures Pytest, DB de test in-memory, clients Keycloak
    │   ├── unit/                # 16 tests unitaires sur tous les services
    │   └── integration/         # 16 tests d'intégration API & matrice de permissions
    ├── alembic/                 # Migrations de schéma
    ├── scripts/seed.sql         # Données de test initiales Sfax
    ├── pyproject.toml           # Dépendances du projet
    └── uv.lock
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

## 🚀 Guide de Démarrage Rapide

### 1. Démarrer les services Docker (PostgreSQL & Keycloak)

Depuis la racine du projet :

```powershell
docker compose up -d
```

### 2. Installer les dépendances du Backend

```powershell
cd backend
uv sync
```

### 3. Appliquer les migrations de base de données

```powershell
uv run alembic upgrade head
```

### 4. Charger les données initiales de test

```powershell
Get-Content .\scripts\seed.sql -Raw | docker exec -i velosf-postgres psql -U postgres -d velosf
```

---

## 🧪 Exécution des Tests Automatisés

Le backend inclut une suite complète de **32 tests** :

```powershell
cd backend
uv run python -m pytest tests -v
```

---

## 🌐 Démarrage du Serveur FastAPI

```powershell
cd backend
uv run uvicorn src.main:app --reload --port 8000
```

### Documentation interactive :
- **Swagger UI** : [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc** : [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
