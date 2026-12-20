# Candidate Manager

Create, view, update, delete, search and filter candidates. **Java 21 / Spring Boot** REST API, **PostgreSQL**
persistence (Flyway migrations), **React** UI, all runnable with Docker Compose.

```
backend/   Spring Boot API (Maven)
  controller/ service/ repository/ model/ dto/ mapper/ specification/ exception/ config/ util/
frontend/  React + Vite UI
  src/api  src/hooks  src/utils  src/constants  src/components/{common,candidates}  src/pages
  e2e/     Playwright end-to-end tests
docs/      DESIGN.md, AI_USAGE.md      scripts/  seed.sh (sample data)
docker-compose.yml  (db + api + ui + pgAdmin)   pgadmin/  (pre-registered DB connection)
```

## Assignment checklist
| Requirement (from the PDF) | Where it is |
|---|---|
| Java application | `backend/` — Java 21, Spring Boot |
| Create / view / update / delete | `POST/GET/PUT/DELETE /api/v1/candidates`, UI forms and dialogs |
| Search | `q` parameter + search box |
| Filter by multiple criteria | 9 combinable filters (status, skills all/any, location, company, experience range, salary cap, date range) |
| Invalid input and errors | Bean validation, RFC 7807 errors, UI field messages ([docs/DESIGN.md](docs/DESIGN.md)) |
| Persist data | PostgreSQL + Flyway migrations, Docker volume |
| Automated tests | 39 backend, 16 frontend, 23 end-to-end |
| Instructions to run | this file |
| Technical / design document | [docs/DESIGN.md](docs/DESIGN.md) (incl. how to scale) |
| AI usage document | [docs/AI_USAGE.md](docs/AI_USAGE.md) |
| Git | repository in this folder |

## Quick start (only Docker required)
```bash
docker compose up -d --build                    # PostgreSQL + API + UI (first build takes a few minutes)
docker compose --profile seed run --rm seed     # optional: load 8 sample candidates
```
| What | URL |
|---|---|
| **App (UI)** | http://localhost:8085 |
| API / Swagger UI | http://localhost:8090 / http://localhost:8090/swagger-ui.html |
| pgAdmin (browse the DB) | http://localhost:8082 &nbsp;(login `admin@admin.com` / `admin`, server "Candidate Manager DB" is pre-registered; password `candidates`) |
| PostgreSQL | `localhost:5434`, db `candidatesdb`, user/password `candidates` |

* Data lives in the Docker volume `candidate-manager_pgdata`: it survives `docker compose stop/down/restart`.
  `docker compose down -v` deletes it. Tables are created automatically (Flyway) on first start.
* A port already in use? Change it: `UI_PORT=4000 API_PORT=9000 docker compose up -d --build`
  (DB port: edit `5434` in `docker-compose.yml`).
* Look at the data from a terminal: `docker exec candidates_postgres psql -U candidates -d candidatesdb -c "select * from candidates"`

## Developing without Docker for the app (hot reload)
Prerequisites: Java 21+, Maven 3.9+, Node 18+, Docker (for the database only).
```bash
docker compose up -d postgres pgadmin            # just the database
cd backend  && mvn spring-boot:run               # API on :8090  (stop the `backend` container first if it is running)
cd frontend && npm install && npm run dev        # UI on http://localhost:5173, proxies /api to :8090
./scripts/seed.sh                                # optional sample data
```
To use your own PostgreSQL instead, set `DB_URL`, `DB_USER`, `DB_PASSWORD`
(default: `jdbc:postgresql://localhost:5434/candidatesdb`, `candidates`, `candidates`).

## Troubleshooting
| Symptom | Fix |
|---|---|
| `port is already allocated / address already in use` | Pick other ports (see above) or stop the program using it (`lsof -nP -iTCP:<port> -sTCP:LISTEN`). |
| UI loads but shows "Cannot reach the server" | `docker compose ps` — is `candidates_backend` up? `docker logs candidates_backend`. |
| Backend cannot connect to the database | Wait for the `postgres` container to be `healthy`; `docker compose ps`. |
| Want a clean slate | `docker compose down -v && docker compose up -d --build` |

## Tests
```bash
cd backend  && mvn test              # 39 tests: unit + API integration (real PostgreSQL via Testcontainers, needs Docker)
cd frontend && npm test              # 16 unit/component tests (Vitest + Testing Library)
cd frontend && npx playwright install chromium   # once
cd frontend && npm run test:e2e      # 23 end-to-end tests: real browser -> UI -> API -> PostgreSQL
```
The e2e run needs the database (`docker compose up -d postgres`). It starts the backend and the UI itself if they are not already
running (or test the Docker stack: `E2E_BASE_URL=http://localhost:8085 npm run test:e2e`). Every test creates its own
uniquely-tagged candidates and deletes them afterwards, so your data is left alone.
It covers create / view / edit / delete, validation and duplicate-email errors, concurrent-edit conflict, search,
every filter, sorting, paging, the pipeline overview cards, the empty state and a backend-down error with retry.

## API (base `/api/v1/candidates`)

| Method | Path | Purpose | Success |
|---|---|---|---|
| POST | `/` | Create | 201 + `Location` |
| GET | `/{id}` | View one | 200 |
| GET | `/` | Search + filter + sort + page | 200 |
| GET | `/stats` | Total and per-status counts (feeds the pipeline overview cards) | 200 |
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
