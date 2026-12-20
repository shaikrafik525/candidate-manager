# AI-assisted development process

**Tool:** Claude Code (CLI/IDE agent) used as a pair programmer, driven from the assignment PDF.

## Where and how AI was used
| Area | How |
|---|---|
| Requirements | Fed the PDF in; AI extracted the checklist (CRUD, search, multi-criteria filter, validation, persistence, tests, docs, scale answer) and flagged that the PDF **requires Java** for the application. |
| Architecture & data model | Discussed options, then AI scaffolded Spring Boot + Flyway + JPA, UUID ids, skills as a child table, unique email index, optimistic-lock `version`. |
| Implementation | AI wrote the backend (entity, DTO records, `Specification`-based search, service, controller, RFC 7807 error handler, request-id logging), the React UI and the docs. |
| Tests | AI generated unit and integration tests from a list of behaviours I asked for (each filter, 409s, bad params, wildcard escaping, SQL-injection attempt). |
| Debugging | AI diagnosed build/test failures from the actual error output (below). |

## How the output was validated
* Everything was **compiled and run**, not just read: `mvn test` (39 tests) against a real PostgreSQL, `npm test` (16), Playwright (23 browser tests against the Docker stack), `vite build`.
* The API was exercised with `curl` against the running app + a seeded database; the UI was served and proxied to the API.
* Tests assert behaviour I could reason about independently (e.g. ALL vs ANY skills on a 4-row dataset where I can count the answer by hand).
* Used real PostgreSQL rather than H2 so migrations, constraints, `LIKE … ESCAPE` and indexes are actually exercised.

## What was changed / corrected after the first AI draft
* **Test compile errors**: a helper named `post` clashed with the static MockMvc import, and `repository.delete(any())` was ambiguous between
  `delete(T)` and `delete(Specification)` → renamed / typed the matcher.
* **Integration-test database**: first attempt (Testcontainers 1.20) could not talk to the installed Docker Engine 29. A second attempt (embedded
  PostgreSQL binary) failed on Apple-silicon. Final fix: keep Testcontainers (the more standard choice) and bump it to 1.21.4, which supports the newer Docker API.
* **Ports**: 8080, 8081 and 3000 were already taken on the dev machine (by other programs and Docker projects), so defaults moved to 8090 (API) and
  8085 (UI), and every port in `docker-compose.yml` can be overridden.
* **Docker**: the database moved from a local Homebrew Postgres into a container, following the compose conventions of another project
  on the machine (alpine image, healthcheck, named volume, pgAdmin). Testing the containers found a real bug in the first Dockerfile (the app
  listened on 8090 inside the container while nginx expected 8080); fixed with `ENV PORT=8080`. The e2e suite was also run against the Docker
  stack, which showed one test leaking data (cleanup only ran when a fixture was requested) — now an automatic fixture.
* Added behaviours the first draft did not have: stable pagination tie-breaker, sort whitelist, escaping of LIKE wildcards,
  race-safe duplicate-email handling, never logging PII.

* **Restructure for readability**: the first draft grouped code by feature in two packages; on review it was reorganised into the standard
  layers (controller/service/repository/model/dto/mapper/…), long methods were split into small named ones, and the frontend was split into
  `api`, `hooks`, `utils`, `constants`, `components`, `pages` with plain, descriptive names.
* **End-to-end tests** (Playwright) were added after the first version. They immediately found a CORS 403 when the UI was opened via
  `127.0.0.1` (fixed in the Vite proxy and the backend default origins) — something unit tests could not see. My first e2e assertions also
  used non-retrying `resolves` checks, which were flaky; they were replaced with `expect.poll`.

* **UI polish**: the first UI was functional but plain. I looked at real screenshots (taken with Playwright) rather than guessing, which showed
  overflowing date inputs, a clipped action column and "1 yrs"; these were fixed iteratively. The pipeline-overview cards needed a small new
  `GET /candidates/stats` endpoint, which was added with unit, integration and e2e tests.

## Where I chose not to follow an AI suggestion (and why)
* **Node.js backend** – the user suggested it; rejected because the assignment explicitly requires Java.
* **H2 for tests** – quicker and common, but it would not run the PostgreSQL-specific migration (`pg_trgm`, GIN indexes) or match PG semantics.
* **Elasticsearch / Redis / Kafka now** – suggested for "scalability"; over-engineering for this size. Documented as the evolution path instead.
* **Auth (Spring Security/JWT), soft delete, CV upload** – left out on purpose to keep the scope to the brief; listed as known limitations.
* **Spring Data REST / Lombok** – would shorten the code but hide the API contract and add magic that is harder to explain in an interview.

## Honest notes
* AI wrote most of the code; I am responsible for being able to explain every part of it. Before submission, re-read
  `CandidateSpecifications`, `CandidateService` and `GlobalExceptionHandler` until you can walk through them without the AI.
* Edit this file so it reflects your own experience/choices — evaluators ask about *your* process.
