# SportsLive 🏟️

A live sports streaming platform that bridges the action on the ground to thousands
of concurrent viewers. Stream football, boxing, basketball and more in adaptive HD,
with live chat, subscriptions, pay-per-view, and an admin control room.

> **Built as a production-shaped reference architecture.** It follows the
> recommended stack: **Next.js + Tailwind + Video.js** frontend, **FastAPI +
> PostgreSQL + Redis** backend, **HLS** streaming via **nginx-rtmp**, JWT auth.

---

## ⚖️ Legal first — streaming rights

You may only stream content you have the **legal right** to distribute. Streaming
broadcaster feeds without permission leads to copyright infringement, DMCA
takedowns and legal action. Legitimate operators do one of:

- purchase broadcasting rights, or partner with leagues/clubs,
- stream **user-generated** or **owned** events.

This project ships with **free public demo HLS streams** so everything works
end-to-end out of the box without touching anyone's rights.

---

## 🏗️ Architecture

```
                 ┌──────────────┐
   OBS / encoder │  Broadcaster │  (on the ground at the stadium/arena)
   ──RTMP──────► │   on-site    │
                 └──────┬───────┘
                        │ rtmp://…/live/<stream_key>
                        ▼
              ┌───────────────────┐   on_publish / on_publish_done
              │  nginx-rtmp + ffmpeg │ ───────────────► FastAPI (flips match live)
              │  packages → HLS      │
              └─────────┬──────────┘
                        │ .m3u8 + .ts segments (HTTP / CDN edge)
                        ▼
   ┌──────────┐   REST + WebSocket   ┌──────────────┐      ┌─────────────┐
   │ Next.js  │ ◄──────────────────► │   FastAPI    │ ◄──► │ PostgreSQL  │
   │ Video.js │   /api, /api/chat/ws │  (API + auth │      │   + Redis   │
   │ (browser)│                      │  + chat + $$ )│      └─────────────┘
   └──────────┘                      └──────────────┘
        ▲
        └── thousands of viewers (served HLS from CDN edge)
```

**Why this scales to 10k+ viewers:** video bytes never touch the API — they are
served as static HLS segments from nginx/CDN edges. The API only handles auth,
metadata, payments and chat, and is horizontally scalable behind a load balancer
(stateless JWT, Redis for shared cache/chat fan-out).

### Repo layout

```
VideoStreamer/
├── backend/      FastAPI app (auth, matches, subs/PPV, chat WS, streaming hooks, admin)
├── frontend/     Next.js 14 (App Router) + Tailwind + Video.js
├── streaming/    nginx-rtmp + ffmpeg (RTMP ingest → HLS) container
├── docker/       docker-compose for the full stack
└── README.md
```

---

## 🚀 Quick start (local dev, no Docker)

You need **Python 3.10+** and **Node 18+**. (Tested with Python 3.13 + Node 24.)

### 1. Backend (FastAPI)

> **Windows PowerShell note:** PowerShell 5.1 does **not** support `&&`. Run each
> command on its own line (as below), or use `;` between them. The `py -3.13`
> launcher is recommended on Windows since the project needs Python 3.10+.

```powershell
cd backend
py -3.13 -m venv .venv          # macOS/Linux: python3 -m venv .venv
.\.venv\Scripts\Activate.ps1    # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>  · interactive docs: <http://localhost:8000/docs>
- On first boot it creates a SQLite DB, seeds demo matches and an admin account.
- **Demo admin:** `admin@sportslive.tv` / `admin12345`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
copy .env.local.example .env.local   # macOS/Linux: cp .env.local.example .env.local
npm run dev
```

Open <http://localhost:3000>. The two live demo matches play immediately; the
PPV / subscription matches show the paywall (mock payments unlock them instantly).

---

## 🐳 Full stack with Docker

Runs Postgres, Redis, the API, the nginx-rtmp streaming server and the frontend.

```bash
cd docker
docker compose up --build
```

- Frontend → <http://localhost:3000>
- API → <http://localhost:8000>
- RTMP ingest → `rtmp://localhost:1935/live`
- HLS playback / RTMP stats → <http://localhost:8080>

### Going live from OBS (real stream)

1. Log in as admin → **Admin → New match** (or pick a seeded one) → **Stream key**.
2. In OBS set **Server** = `rtmp://localhost:1935/live` and **Stream Key** = the key shown.
3. Start streaming. nginx calls `on_publish`, the match auto-flips to **live**, and
   the player at `/watch/<id>` plays the HLS output. Stop streaming → match ends.

---

## ✨ Features

**Viewers**
- Live & upcoming match grids, schedule with sport filters, dark-mode UI
- Video.js HLS player with adaptive bitrate + live UI
- Real-time live chat (WebSocket) with viewer counts
- Live scoreboards, kickoff countdowns
- Accounts (JWT), free tier, subscriptions, pay-per-view

**Admin**
- Stream control (go live / end), broadcaster stream-key generation
- Create / manage matches, set access tier + PPV price
- Revenue + viewer + user analytics dashboard
- User management

**Monetization** (mocked gateway, ready for real integration)
- Free (ad-supported) · Basic KES 299/mo · Premium KES 999/mo
- Pay-per-view per event (e.g. boxing KES 500)

---

## 🔌 Key API endpoints

| Method | Path | Purpose |
|-------|------|---------|
| POST | `/api/auth/register` · `/api/auth/login` | Auth (returns JWT) |
| GET  | `/api/matches` · `/api/matches/live` | List matches |
| GET  | `/api/matches/{id}/playback` | Access-checked stream URL |
| WS   | `/api/chat/ws/{id}?token=…` | Live chat + viewer count |
| POST | `/api/subscriptions/subscribe` · `/ppv` | Payments |
| POST | `/api/streaming/on-publish[-done]` | nginx-rtmp hooks |
| GET  | `/api/admin/analytics` | Dashboard metrics |
| POST | `/api/admin/matches/{id}/go-live` | Stream control |

Full interactive reference at `/docs` (Swagger).

---

## 🔐 Configuration

Backend reads env vars (see `backend/.env.example`). Notable ones:

- `DATABASE_URL` — SQLite by default; set Postgres URL in production.
- `SECRET_KEY` — **change this** to a long random string in production.
- `HLS_BASE_URL` / `RTMP_INGEST_URL` — point at your CDN / ingest.
- `DEMO_HLS_URL` — fallback stream used when a match has no real source yet.

Frontend reads `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` (see `frontend/.env.local.example`).

---

## 🗺️ Roadmap

- **Phase 1 (this MVP):** auth, single/multi live channels, HLS playback, chat, subs/PPV, admin. ✅
- **Phase 2:** real payments (M-Pesa Daraja STK push + Stripe), email notifications, DVR rewind, Redis pub/sub chat fan-out across API replicas.
- **Phase 3:** managed video provider option (Mux / Cloudflare Stream / AWS IVS), AI highlight generation, live stats, multi-language commentary, native mobile apps, Kubernetes auto-scaling + CDN.

### Production scaling notes

- Swap nginx-rtmp self-hosting for **Mux / Cloudflare Stream / AWS IVS** to get a
  global CDN + adaptive transcoding with near-zero ops.
- Run multiple stateless API replicas behind a load balancer; move chat broadcast
  to **Redis pub/sub** (the `RoomManager` in `app/realtime.py` is the seam to replace).
- Use Redis for hot caches (match lists, viewer counts) and Postgres read replicas.
- Containerize and deploy on Kubernetes with HPA on CPU + connection count.

---

## 🧪 Tech stack

Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS, Video.js, Zustand
Backend: FastAPI, SQLAlchemy 2, Pydantic v2, python-jose (JWT), passlib/bcrypt
Data: PostgreSQL, Redis · Streaming: nginx-rtmp + ffmpeg (HLS) · Infra: Docker Compose
