# Running UrbanAI with Docker on localhost

## Prerequisites

- Docker and Docker Compose installed
- (Optional) Copy `.env.example` to `.env` and set `JWT_SECRET` for production

## Build and run

From the project root:

```bash
docker compose up --build -d
```

- **First run:** Builds backend and frontend images, starts MongoDB, then backend, then frontend.
- **Frontend** is served at **http://localhost** (port 80).
- **API** is available at **http://localhost/api** (proxied by the frontend container to the backend).
- **Backend** is also reachable directly at **http://localhost:8000** (e.g. for health checks).
- **MongoDB** is on **localhost:27017** (for tools like Compass).

## Default login

After the app is up, log in with:

- **Username:** `commissioner`
- **Password:** `admin123`

## Useful commands

| Command | Description |
|--------|-------------|
| `docker compose up --build -d` | Build and start all services in background |
| `docker compose down` | Stop and remove containers |
| `docker compose logs -f` | Follow logs from all services |
| `docker compose logs -f backend` | Follow backend logs only |
| `docker compose ps` | List running containers |

## Ports

| Service   | Port  | URL                    |
|----------|------|------------------------|
| Frontend | 80   | http://localhost       |
| Backend  | 8000 | http://localhost:8000  |
| MongoDB  | 27017| localhost:27017        |

The React app is built with `REACT_APP_BACKEND_URL=""`, so it calls `/api` on the same origin; Nginx in the frontend container proxies `/api` to the backend container.
