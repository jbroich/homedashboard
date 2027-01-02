# Home Dashboard

Home Dashboard is a private smart-home application for collecting room-climate
measurements and showing them in a dashboard. It is intended to run on a
Raspberry Pi style deployment with PostgreSQL, MQTT, a Spring Boot backend, and
an Expo frontend.

## Current Scope

The `main` branch contains the backend, frontend, Docker files, and GitHub
Actions image publishing.

## Architecture

```text
sensors / Zigbee2MQTT -> MQTT -> Spring Boot -> PostgreSQL -> REST API
```

- Backend: Java 21, Spring Boot 3.4, Spring Web, Spring Data JPA.
- Frontend: Expo, React Native, TypeScript.
- Database: PostgreSQL for runtime, H2 for tests.
- MQTT client: Eclipse Paho.
- Docker: one backend image, one frontend image, and a root Compose stack.

## Repository Layout

- `docker-compose.yml` - Raspberry Pi runtime stack.
- `docker-compose.local.yml` and `dev/` - local builds, configuration, and sample data.
- `.env.example` - template for Raspberry Pi stack configuration.
- `backend/` - Spring Boot application, tests, backend image definition.
- `frontend/` - Expo application, static web export, frontend image definition.
- `.github/workflows/build-and-push.yml` - backend and frontend image builds for
  `main`.
- `AGENTS.md` - durable Codex context and working rules.

## Configuration

Use `.env.example` as the template for deployment configuration. Runtime values
belong in `.env` next to `docker-compose.yml` or in server environment
variables, not in Git.

Important runtime variables:

- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `SERVER_PORT`
- `FRONTEND_PORT`
- `MQTT_ENABLED`
- `MQTT_BROKER_URL`
- `MQTT_TOPIC`
- `MQTT_CLIENT_ID`

Application defaults keep MQTT disabled unless it is explicitly enabled.

## Local Development

With Docker Engine 25+ and Compose 2.20.2+, start PostgreSQL, Spring Boot, and the
Expo web build from the repository root with one command.

```bash
docker compose --env-file dev/.env.example -f docker-compose.yml -f docker-compose.local.yml -p homedashboard-dev up --build --wait
```

The command builds the application images from the current checkout and uses a
dedicated Compose project and database volume. The development example disables
MQTT and the frontend uses its `/api/` proxy. Run the same command after changing
backend or frontend code to rebuild the images.

Compose gives Spring Boot the database password through
`SPRING_DATASOURCE_PASSWORD`. Set that variable to your local database password
when running the backend directly from an IDE.

Check the containers with the same Compose options.

```bash
docker compose --env-file dev/.env.example -f docker-compose.yml -f docker-compose.local.yml -p homedashboard-dev ps
```

Compose waits for a successful chart request through the frontend proxy.
Once the command succeeds, open `http://localhost:8080`. The first start seeds an
empty database with two living-room readings. The latest one shows 21.5 °C and
45% humidity. You can also see it directly at
`http://localhost:8080/api/measurements/livingroom/latest`.

Stop the containers with `down` to retain local data.

```bash
docker compose --env-file dev/.env.example -f docker-compose.yml -f docker-compose.local.yml -p homedashboard-dev down
```

## Database Migrations

Flyway applies the SQL files in `backend/src/main/resources/db/migration/` when
the backend starts. Hibernate then checks that the entities match the tables,
and the backend refuses to start if they do not.

To change the schema, add the next numbered file, for example
`V2__add_measurement_source.sql`, together with the entity change, then run the
backend tests. Never edit, rename, or delete a migration that has been applied
anywhere: Flyway stores its checksum and stops the next start. Correct a mistake
with a new migration.

## API

Current measurement endpoints:

```text
GET /api/measurements/{room}/latest
GET /api/measurements/{room}/chart/{range}
GET /api/measurements/{room}/chart/{range}?to=2026-04-30T23:59:59%2B02:00
```

Supported chart ranges are defined in `ChartRange`.

### Derived values in the latest reading

The latest endpoint also returns `absoluteHumidityGPerM3` (g/m³) and
`dewPointC` (°C). The room view rounds both to one decimal place. The API
keeps double precision. Neither value is stored or added to chart points.

For air temperature `T` in °C and relative humidity fraction `r = humidity / 100`,
the Magnus approximation over liquid water gives the following estimates.

- `x = 17.62 × T / (243.12 + T)`
- Water vapor pressure in hPa is `e = 6.112 × exp(x) × r`.
- Absolute humidity is `216.7 × e / (273.15 + T)`.
- Dew point is `243.12 × γ / (17.62 − γ)`, where `γ = ln(r) + x`.

Inputs must be finite and within −45 to 60 °C and 0 to 100% relative
humidity, inclusive. Missing or invalid inputs yield two nulls. At 0%,
absolute humidity is zero and dew point is null. At 20 °C and 50%, expect
about 8.6 g/m³ and a dew point of 9.3 °C.

## Raspberry Pi

The Raspberry Pi runs PostgreSQL, the backend image, and the frontend image via
`docker-compose.yml`.

To refresh the running stack:

```bash
cd ~/homedashboard
docker compose pull
docker compose up -d
```

Set real production values in `.env`. Do not commit that file.

### First start with Flyway

The first backend version with Flyway takes over the existing database: it keeps
the measurements, creates `flyway_schema_history`, and adds a missing index.
Before pulling that version, make a backup and prove that it can be restored. Run
these commands one at a time.

```bash
cd ~/homedashboard
docker compose exec -T postgres pg_dump -U <POSTGRES_USER> -d <POSTGRES_DB> -Fc > <BACKUP_FILE>
docker compose exec postgres createdb -U <POSTGRES_USER> restore_test
docker compose exec -T postgres pg_restore -U <POSTGRES_USER> -d restore_test --exit-on-error < <BACKUP_FILE>
docker compose exec postgres psql -U <POSTGRES_USER> -d restore_test -c "SELECT count(*), max(ts) FROM measurement"
docker compose exec postgres dropdb -U <POSTGRES_USER> restore_test
```

Compare the count and latest timestamp with the live database, and keep a copy of
the backup on another machine. After the update, `docker compose logs backend`
must show `Started HomedashboardApplication`. A `Schema-validation` error means
that the existing table differs from the entity; the measurements are still there.
