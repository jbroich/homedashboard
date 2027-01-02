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
- `deploy/` - deployment, backup, and restore scripts for the Raspberry Pi.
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

- `IMAGE_TAG`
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

The Raspberry Pi runs PostgreSQL, the backend, and the frontend from
`docker-compose.yml`. Zigbee2MQTT and the MQTT broker run in a separate Compose
project that must be started first, because the backend joins its network
`zigbee-stack_default`. Deployments never touch that project.

### Automatic deployment

A systemd timer runs `deploy/deploy.sh` every five minutes. When `main` has a new
commit and both of its images are published, the script does the following.

1. Write a local database backup to `backups/`. It keeps the newest five.
2. Check out the commit, set `IMAGE_TAG` in `.env` to it, and start the containers.
3. Wait until the dashboard can read from the database.
4. If that fails, return to the previous version. The failed commit is not tried
   again, and the next commit on `main` is deployed as usual.

Returning to the previous version does not undo database changes. Use a restore
for that.

### Setup

The checkout must be in `/opt/homedashboard` and belong to a user who may run
Docker. Docker Engine 25+ is required. Replace `<user>` with that user.

```bash
sudo install -d -o <user> -g <user> /opt/homedashboard
git clone https://github.com/jbroich/homedashboard.git /opt/homedashboard
cd /opt/homedashboard
```

Create `.env` from `.env.example`, or copy the existing one and add
`IMAGE_TAG=latest`. Keep the existing database name, user, and password. Run the
first deployment by hand, then enable the timer.

```bash
deploy/deploy.sh
sudo cp deploy/homedashboard-deploy@.* /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now homedashboard-deploy@<user>.timer
```

### Operation

| Task | Command |
| --- | --- |
| Show deployments | `journalctl -u homedashboard-deploy@<user>` |
| Deploy now | `sudo systemctl start homedashboard-deploy@<user>` |
| Pause deployments | `sudo systemctl disable --now homedashboard-deploy@<user>.timer` |
| Try a failed commit again | `rm backups/failed-version` |
| Create a backup | `deploy/backup.sh` |
| Restore a backup | `deploy/restore.sh backups/<file>.dump` |

A restore discards measurements taken after the backup. The replaced database
stays available as `<POSTGRES_DB>_before_restore` until the next restore.
