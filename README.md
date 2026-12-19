# Candidate Manager

Create, view, update, delete, search and filter candidates. **Java 21 / Spring Boot** REST API, **PostgreSQL**
persistence (Flyway migrations), **React** UI.

```
frontend/  React + Vite UI              backend/  Spring Boot API (Maven)
docs/      DESIGN.md, AI_USAGE.md       scripts/  seed.sh (sample data)
```

## Prerequisites
Java 21+, Maven 3.9+, Node 18+, PostgreSQL 14+ (or Docker).

## Run it

**1. Database** (pick one)
```bash
docker compose up -d db                      # easiest (set PG_PORT=5433 if 5432 is busy)
# or, with a local PostgreSQL:
psql -d postgres -c "CREATE ROLE candidates LOGIN PASSWORD 'candidates'" \
                 -c "CREATE DATABASE candidatesdb OWNER candidates"
```
Tables are created automatically on startup by Flyway. Override the connection with
`DB_URL`, `DB_USER`, `DB_PASSWORD` (defaults: `jdbc:postgresql://localhost:5432/candidatesdb`, `candidates`, `candidates`).

**2. Backend** → http://localhost:8090
```bash
cd backend && mvn spring-boot:run            # change port with PORT=...
```
Swagger UI: http://localhost:8090/swagger-ui.html · Health: `/actuator/health`

**3. Sample data (optional)**
```bash
./scripts/seed.sh
```

**4. Frontend** → http://localhost:5173
```bash
cd frontend && npm install && npm run dev    # API_URL=http://host:port if the backend is elsewhere
```

## Tests
```bash
cd backend  && mvn test        # 36 tests; integration tests start a throw-away PostgreSQL via Testcontainers (needs Docker)
cd frontend && npm test        # 6 tests (Vitest + Testing Library)
```

## API (base `/api/v1/candidates`)

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | `/` | Create | 201 + `Location` |
| GET | `/{id}` | View one | 200 |
| GET | `/` | Search + filter + sort + page | 200 |
| PUT | `/{id}` | Update (full replace) | 200 |
| DELETE | `/{id}` | Delete | 204 |

**Search / filter query parameters** (all optional, combined with AND):

| Param | Meaning |
|---|---|
| `q` | Free text; every word must match name, email, title, company, location or a skill (case-insensitive substring) |
| `status` | One or more of `NEW,SCREENING,INTERVIEW,OFFER,HIRED,REJECTED` (comma separated) |
| `skills` + `skillMatch` | `java,react` with `ALL` (default) or `ANY` |
| `location`, `company` | Case-insensitive substring |
| `minExperience`, `maxExperience` | Years, inclusive |
| `maxExpectedSalary` | Upper bound |
| `createdFrom`, `createdTo` | `YYYY-MM-DD`, inclusive |
| `page`, `size`, `sort` | 0-based page, size 1–100 (default 20), `sort=lastName,asc` (whitelisted fields) |

Example: `GET /api/v1/candidates?q=acme&status=INTERVIEW,OFFER&skills=java,sql&minExperience=5&sort=yearsOfExperience,desc`

**Errors** use RFC 7807 (`application/problem+json`): `400` validation / bad parameters (with an `errors` map per field),
`404` unknown id, `409` duplicate email or stale `version`, `500` generic message (details only in logs).

```json
{ "title": "Validation failed", "status": 400, "detail": "One or more fields are invalid",
  "errors": { "email": "must be a well-formed email address" } }
```

Design rationale and the scaling plan are in [docs/DESIGN.md](docs/DESIGN.md); AI usage in [docs/AI_USAGE.md](docs/AI_USAGE.md).
