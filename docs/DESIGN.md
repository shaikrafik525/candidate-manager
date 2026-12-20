# Technical design

## Scope
Single-purpose service: CRUD + search/filter over candidate records, a React UI on top. Optimised for clarity and
correctness first, with the seams needed to scale (see the last section).

## Stack and why
| Choice | Reason |
|---|---|
| Java 21, Spring Boot 3 | Required language; mature web/validation/JPA ecosystem, minimal boilerplate. |
| PostgreSQL | Relational data with unique constraints, rich indexing (GIN/trigram), strong ecosystem; also what we would use at scale. |
| Flyway | Schema is versioned code. Hibernate runs with `ddl-auto=validate`, so a drift between entities and schema fails at startup. |
| Spring Data JPA + Specifications | Type-safe dynamic filtering (`q` + 9 optional filters) without string-built SQL. |
| Docker Compose | One command (`docker compose up -d --build`) runs PostgreSQL, API, UI (nginx) and pgAdmin, so the app runs the same on any machine; data lives in a named volume. |
| React + Vite | Fast dev loop; Vite proxies `/api` so there is no CORS in dev (CORS is still configured for deployments). |

## Architecture
Classic layers, one package each: `controller` (HTTP + validation) → `service` (rules, transactions) → `repository`
(persistence) with `specification` building the dynamic search query. The entity (`model`) is never exposed: requests and
responses are `record` DTOs (`dto`) converted by `mapper`, so the API can evolve independently of the table layout.
`exception` has the domain exceptions and the single `GlobalExceptionHandler`; `config` has CORS and the request-logging
filter; `util` has small helpers (text normalising, paging rules).

Frontend: `api/` (HTTP calls), `hooks/` (state and behaviour such as `useCandidateSearch`, `useDebounce`),
`utils/` (pure functions: query building, form validation/mapping, formatting), `constants/`, `components/` (`common` = reusable,
`candidates` = feature UI) and `pages/` (screen that wires them together). Pure logic lives outside components so it is easy to unit-test.

## Data model
`candidates` (UUID pk) 1—N `candidate_skills(candidate_id, skill)`.
* **UUID ids**: non-guessable, safe to expose, generated without a DB round trip.
* **Skills as rows, not a text column**: exact, indexable `skill = ?` lookups; ALL/ANY matching is an `EXISTS` per skill.
* **Email**: trimmed and lower-cased by the service; a **unique index** is the real guarantee (the service's `exists` check
  is only for a friendly message — a race is caught from the constraint and also returns 409).
* **status** is a string enum (`NEW … REJECTED`); **version** column for optimistic locking; `created_at/updated_at` as `timestamptz`.
* CHECK constraints duplicate the key validation rules (experience 0–60, salary ≥ 0) as a last line of defence.

## API design
Versioned REST (`/api/v1`), nouns + HTTP verbs, correct status codes (201+`Location`, 204, 400/404/409), a stable paging
envelope (`content,page,size,totalElements,totalPages`) rather than leaking Spring's `Page` JSON, and OpenAPI docs via springdoc.
`GET /candidates/stats` returns the total and per-status counts for the UI's pipeline overview (one `GROUP BY` query).
`PUT` is a full replace; it accepts the `version` the client last saw — a stale value returns **409** instead of silently
overwriting someone else's edit (lost-update protection; the UI sends it automatically).

## Search & filtering
* `q` is split into words; **each word must match** at least one of first/last name, email, title, company, location or any skill.
  "acme bangalore java" narrows rather than widens, which is what recruiters expect.
* Structured filters (status, skills ALL/ANY, location, company, experience range, salary cap, created date range) are ANDed.
* LIKE wildcards in user input (`%`, `_`, `\`) are escaped, so searching for `50%` is literal. All values are bind parameters.
* Pagination is bounded (`size ≤ 100`); sorting is limited to a whitelist and always adds `id` as a tie-breaker so pages are stable.
* Trigram GIN indexes (`pg_trgm`) on the searched columns let `LIKE '%x%'` avoid a full scan as the table grows.
* A `@BatchSize` on skills means a page of 100 candidates loads skills in 2 queries, not 101.

## Error handling
A single `@RestControllerAdvice` maps every failure to RFC 7807 problem JSON: field-level validation messages (400), malformed
JSON / bad enum / bad date / bad UUID (400), unknown id (404), duplicate email or stale version (409), anything else → generic
500 (stack trace only in the log). The UI shows field errors next to inputs and other errors in a banner/toast, and handles
an unreachable backend.

## Security
* Parameterised queries only; sort fields whitelisted; page size capped; request/field length limits (also in the DB).
* Output is JSON rendered by React (escaped by default) — no `dangerouslySetInnerHTML`.
* CORS restricted to configured origins and methods; no stack traces or internal messages in responses; secrets come from env vars.
* **Not implemented (out of scope, called out deliberately):** authentication/authorisation. Candidate data is personal data, so
  in production this would sit behind OIDC/JWT with roles (recruiter / admin), audit logging, and GDPR-style delete/export.
  Delete is currently a hard delete for simplicity.

## Logging
SLF4J; each request gets an 8-char id (MDC → every log line, `X-Request-Id` response header) plus one access line
(method, path, status, ms). Create/update/delete log the entity id only — **never email/phone** (PII).

## Testing
* **Unit** (JUnit 5 + Mockito): normalisation, duplicate/race handling, stale version, not-found, range validation, LIKE escaping, paging rules.
* **Integration** (`@SpringBootTest` + MockMvc + real PostgreSQL in Testcontainers, Flyway migrations included): full CRUD,
  validation errors, 409s, search tokens, each filter, ALL vs ANY skills, date range, sorting/paging, bad parameters, SQL-injection attempt.
  Using real PostgreSQL (not H2) means the migrations, constraints, `LIKE ... ESCAPE` and indexes are what is really tested.
* **Frontend unit** (Vitest + Testing Library): query building, form validation/mapping, debounce hook, form behaviour incl. server field errors.
* **End-to-end** (Playwright, real browser → UI → API → PostgreSQL): the user journeys listed in the README. Each test creates its own
  tagged data and cleans it up, so tests run in parallel and never touch other data. (This layer found a real bug during development:
  the API rejected requests that came through the dev proxy with a 127.0.0.1 origin.)

## Evolving for a much larger system
Done in order of "cheapest, highest payoff first":

1. **Measure** — Micrometer/Prometheus metrics, slow-query log, `EXPLAIN ANALYZE` on the real filters; add indexes only where data shows a need.
2. **Query shape** — Trigram indexes are already there. Add composite indexes for the dominant filters (e.g. `(status, created_at)`);
   replace `OFFSET` paging with **keyset (cursor) paging** for deep pages; avoid `COUNT(*)` on every request (cache or estimate).
3. **Dedicated search** — At millions of rows and richer relevance needs (typo tolerance, ranking, synonyms for skills), index candidates
   into **OpenSearch/Elasticsearch** (or Postgres full-text first). Postgres stays the source of truth; changes flow via the
   **transactional outbox → Kafka → indexer** so search is eventually consistent and rebuildable.
4. **Database scaling** — PgBouncer/connection pool sizing, **read replicas** for search traffic, then partitioning (e.g. by tenant or created_at)
   if a table gets very large. Archive/soft-delete old candidates.
5. **App tier** — The service is stateless: run N instances behind a load balancer (Kubernetes + HPA). Add Redis for hot reads / rate limiting,
   per-user **rate limits**, and an ETag/`If-Match` header in place of the body `version`.
6. **Multi-tenancy & security** — `tenant_id` on every table (and in every index prefix) with row-level security; OIDC auth, RBAC, audit trail.
7. **Operations** — CI (build, test, image scan), blue/green deploys, backups + PITR, structured JSON logs with trace ids (OpenTelemetry),
   bulk import via async jobs rather than the request path.
8. **Team scale** — If ownership splits (e.g. search, pipeline, notifications) carve out services along those seams;
   start from the modular package structure already used here rather than going to microservices early.

## Known trade-offs / limitations
* Hard delete; no auth; no file/CV upload; no duplicate detection beyond email; status transitions are unrestricted.
* The `q` search is substring-based (no ranking/typo tolerance) — appropriate for this size.
* Sorting by last name is case-sensitive per DB collation.
