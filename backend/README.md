# VéloSF Platform

A smart bicycle rental and station management platform designed for the city of Sfax.

## Description

VéloSF is a web and mobile platform designed to simplify bicycle rental and fleet management across multiple stations in Sfax.

The platform provides:

- **Bicycle Management:** Manage bicycles, types, suppliers, and maintenance.
- **Station Management:** Monitor stations, capacities, and bicycle availability.
- **Rental Management:** Handle subscriptions, temporary cards, bicycle rentals, and returns.
- **User Management:** Manage administrators, managers, technicians, and subscribers.
- **Maintenance Management:** Report bicycle breakdowns and schedule repairs.
- **Fleet Rebalancing:** Organize bicycle transfers between stations using assigned technicians, trucks, and itineraries.
- **Authentication & Authorization:** Secure access using Keycloak and JWT.

## Tech Stack

| Technology | Purpose |
|---|---|
| Flutter | Web and Mobile Frontend |
| FastAPI | Backend REST API |
| Python | Backend Programming Language |
| PostgreSQL | Relational Database |
| SQLModel | ORM and Data Models |
| SQLAlchemy | Database Connectivity |
| Alembic | Database Migrations |
| asyncpg | Asynchronous PostgreSQL Driver |
| Keycloak | Authentication and Authorization |
| python-jose | JWT Verification |
| Docker & Docker Compose | Containerization and Services |
| uv | Python Dependency and Environment Management |
| Pytest | Backend Testing |

## Project Structure

```text
VéloSF/
│
├── backend/
│   ├── .venv/
│   ├── src/
│   │   ├── main.py
│   │   ├── config/
│   │   │   └── database.py
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── integrations/
│   │       ├── keycloak/
│   │       └── ai/
│   │
│   ├── alembic/
│   │   └── versions/
│   ├── alembic.ini
│   ├── .env
│   ├── pyproject.toml
│   └── uv.lock
│
├── docker/
│   └── postgres/
│       └── init.sql
│
├── frontend/
│
├── docker-compose.yml
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Python 3.11 or higher
- uv
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone <repository-url>
cd VéloSF
```

### 2. Start PostgreSQL and Keycloak

From the project root directory:

```bash
docker compose up -d
```

### 3. Verify Docker Containers

```bash
docker compose ps
```

### 4. View Container Logs

```bash
docker compose logs -f
```

### 5. Configure Backend Environment

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file:

```env
DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:5432/velosf
```

Make sure the database credentials and port match your `docker-compose.yml` configuration.

### 6. Install Backend Dependencies

```bash
uv sync
```

This command automatically:

1. Creates the `.venv` virtual environment if it does not exist.
2. Installs dependencies declared in `pyproject.toml`.
3. Uses `uv.lock` to ensure consistent dependency versions.

No manual virtual environment activation is required.

### 7. Test PostgreSQL Connection

```bash
docker exec -it velosf-postgres psql -U postgres -d velosf
```

To exit PostgreSQL:

```sql
\q
```

### 8. Database Migrations (Alembic)

VéloSF uses Alembic to manage database schema changes and SQLModel migrations.

All commands must be executed from the `backend` directory.

**1. Check the current database migration**

```bash
uv run alembic current
```

**2. Generate the initial migration**

```bash
uv run alembic revision --autogenerate -m "Initial database schema"
```

This command automatically detects changes in SQLModel models and generates a migration file inside `alembic/versions/`.

**3. Apply migrations to the database**

```bash
uv run alembic upgrade head
```

**Useful Alembic Commands**

| Command | Description |
|---|---|
| `uv run alembic current` | Display the current database revision |
| `uv run alembic history` | Display migration history |
| `uv run alembic revision --autogenerate -m "message"` | Generate a migration |
| `uv run alembic upgrade head` | Apply all pending migrations |
| `uv run alembic downgrade -1` | Roll back the last migration |

**Note:** Always review generated migration files before applying them. Make sure PostgreSQL is running and all SQLModel models are imported before generating migrations.

### 9. Run the FastAPI Server

From the `backend` directory:

```bash
uv run uvicorn src.main:app --reload
```

The `--reload` option automatically restarts the server when source files change.

### 10. Access the API

Once the server is running:

- **API Base URL:** http://127.0.0.1:8000
- **Swagger UI:** http://127.0.0.1:8000/docs
- **ReDoc:** http://127.0.0.1:8000/redoc
- **OpenAPI JSON:** http://127.0.0.1:8000/openapi.json

### 11. Access Keycloak

Keycloak administration console:

http://localhost:8080

Development credentials (if configured in Docker Compose):

- Username: `admin`
- Password: `admin123`

## Useful Commands

| Command | Description |
|---|---|
| `uv sync` | Install and synchronize dependencies |
| `uv add package_name` | Add a dependency |
| `uv remove package_name` | Remove a dependency |
| `uv run pytest` | Run backend tests |
| `uv run uvicorn src.main:app --reload` | Start FastAPI |
| `docker compose up -d` | Start Docker services |
| `docker compose down` | Stop Docker services |
| `docker compose ps` | Check container status |
| `uv run alembic upgrade head` | Apply database migrations |

To stop the FastAPI server, press `CTRL + C` in the terminal.

---

## Initialisation de la base de données

### 1. Insérer les données de test

Exécuter la commande suivante depuis le dossier `backend` pour importer les données initiales depuis `scripts/seed.sql` :

```powershell
Get-Content .\scripts\seed.sql -Raw | docker exec -i velosf-postgres psql -U postgres -d velosf
```

### 2. Accéder à PostgreSQL

Pour ouvrir le terminal PostgreSQL :

```powershell
docker exec -it velosf-postgres psql -U postgres -d velosf
```

### 3. Vérifier les données insérées

Exécuter les requêtes SQL suivantes :

```sql
SELECT * FROM utilisateurs;
SELECT * FROM stations;
SELECT * FROM velos;
SELECT * FROM locations;
SELECT * FROM missions;
```

### 4. Quitter PostgreSQL

```sql
\q
```

**Remarque :** Le script `seed.sql` contient des données de test. Il doit être exécuté après l'application des migrations Alembic. Il est destiné à une première initialisation de la base de données et ne doit pas être exécuté plusieurs fois sur la même base.


---

**Note:** `.venv/` and `.env` should not be committed to Git. Keep `pyproject.toml` and `uv.lock` in the repository so that all team members can reproduce the same Python environment.

**Development Team – VéloSF Platform**