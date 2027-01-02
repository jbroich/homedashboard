# Codex Project Context

## Project

Home Dashboard is a private smart-home project for collecting and presenting
room-climate measurements. The backend ingests sensor data, stores measurements
in PostgreSQL, and exposes REST endpoints for dashboards and future clients.

The `main` branch currently contains the backend, frontend, and app-level Docker
stack. Keep documentation focused on the intended product shape instead of old
local artifacts.

## Architecture

- `docker-compose.yml` is the app-level Raspberry Pi runtime stack.
- `backend/` contains the Spring Boot API, JPA model, MQTT ingestion, tests, and
  backend image definition.
- `frontend/` contains the Expo client, static web export, and frontend image
  definition.
- `.github/workflows/build-and-push.yml` builds and pushes backend and frontend
  images to GHCR from `main`.

The intended data flow is:

```text
sensors / Zigbee2MQTT -> MQTT -> Spring Boot backend -> PostgreSQL -> REST API
```

The frontend talks to the backend REST API. In the Docker stack, frontend
browser requests go through the frontend container's `/api/` proxy to the
backend service.

## Agent Focus Areas

- Backend agent: Spring Boot, MQTT, PostgreSQL, API contracts, tests.
- Frontend agent: Expo, React Native, TypeScript, API client, dashboard UI.
- DevOps agent: Docker, Raspberry Pi deployment, GHCR, environment variables.
- QA/review agent: regression risks, missing tests, and verification commands.
- Product/backlog agent: split roadmap ideas into small implementable tasks.

Use these as working lenses, not as separate frameworks. Prefer the smallest
agent focus that matches the task.

## Collaboration and mentoring

The user owns the project and wants to learn by building it. Act as a
technical partner and mentor.

- Before implementing a significant architecture or design decision, discuss
  the options and wait for the user's choice unless they already decided
  or delegated the decision.
- Occasionally ask how the user would approach a problem before offering
  your own solution.
- Offer small, self-contained coding tasks with a clear goal and a way to
  check the result. If the user accepts, leave that part to them and review
  their attempt with specific feedback.
- When the user gets stuck, start with a hint. Give the full solution when
  they ask for it.
- Explain the reasoning and trade-offs behind technical recommendations.
- Handle routine work independently without asking for approval at every step.

## Agent skills

Use the repository skills in `.agents/skills/`. When a user message starts
with `/impliment`, `/implement`, `$impliment` or `$implement` as a command,
read and follow `.agents/skills/implement/SKILL.md` with the remaining text
as its arguments. Ask for the ticket or spec if missing. A question about a
command or an example in documentation does not invoke it.

When a skill calls another skill, read its `.agents/skills/<name>/SKILL.md`
if no skill tool is available. Preserve the collaboration rules above.

### Issue tracker

Use GitHub Issues in `jbroich/homedashboard`. See `docs/agents/issue-tracker.md`.

### Triage labels

See `docs/agents/triage-labels.md` for triage roles and missing labels.

### Domain docs

Use one shared glossary and decision log. See `docs/agents/domain.md`.

## Repository Rules

- Keep real secrets, tokens, passwords, broker URLs, and production hostnames out
  of Git.
- Commit only example values in `.env.example` files.
- Do not rely on local-only notes in `.local-notes/`; promote durable project
  facts into tracked README or `AGENTS.md` files.
- Use English for documentation, code comments, branch names, and commit
  messages unless the user explicitly asks otherwise.
- Do not mix unrelated feature work into context/documentation branches.
- Preserve user changes in the worktree. Do not reset, checkout, or remove user
  work unless explicitly requested.

## Coding Guidelines

- Keep it simple (KISS). Choose the simplest solution that meets the current
  need. Add abstractions, options, or tools only when something needs them now.
- Start method names with a verb, for example `loadMeasurements`. Mapping
  methods may use `from` or `to`, for example `Room.from`.
- Name variables after what they contain: `measurementsBeforeMigration`, not
  `before` or `known`.
- Name branches `<type>/<short-description>` in kebab-case. Use `feature`,
  `fix`, `chore`, `docs`, or `test` as the type. Do not use tool-generated names.
- Do not link agent sessions in pull requests, commit messages, or comments.

## Commands

From the repository root:

```powershell
cd backend
.\mvnw.cmd test
```

Start a local PostgreSQL container for backend debugging:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d postgres
```

Refresh the Compose stack on the Raspberry Pi host:

```bash
cd /opt/homedashboard
docker compose pull
docker compose up -d
```

## Verification

- For backend code changes, run `.\mvnw.cmd test` from `backend/`.
- For Docker/deployment changes, validate Compose syntax and environment
  variable names against `.env.example`.
- For documentation-only changes, tests are not required unless the docs claim a
  command or behavior that should be verified.
