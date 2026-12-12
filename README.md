# Typeform Clone

A full-stack conversational form builder, public respondent experience, and analytics platform inspired by Typeform. Built with a **Vercel-hosted Next.js (TypeScript) frontend**, a **Render-hosted FastAPI (Python) backend**, and **SQLite (SQLAlchemy)**.

---

## Live Demo

Evaluators can access the deployed application directly in any modern browser—no local cloning, setup, or terminal commands are required.

| Resource | URL |
| --- | --- |
| **Live Application URL** | `https://<your-vercel-app>.vercel.app` *(placeholder — replace after deployment)* |
| **Backend Health URL** | `https://<your-render-service>.onrender.com/health` *(placeholder — replace after deployment)* |
| **GitHub Repository** | `https://github.com/<your-username>/<your-repo>` *(placeholder — replace with repository URL)* |
| **Example Public Form URL** | `https://<your-vercel-app>.vercel.app/forms/<published-form-id>` *(placeholder — replace after publishing a form)* |

### User Journeys
- **Creator Journey:** Sign up at `/signup` → create and customize a form in the builder → publish the form → copy and share the public form link (and inspect analytics/CSV exports in Results).
- **Respondent Journey:** Open the public `/forms/[id]` link (no login required) → answer questions one at a time with conditional logic → submit without authentication.

---

## Key Features

- **Authentication & Private Workspaces:** Email/password signup and login with bcrypt password hashing, HTTP-only session cookies (`tf_session`), CSRF token protection (`X-CSRF-Token`), owner-scoped form isolation, and account settings with password change (invalidating prior sessions) and sign out.
- **Workspace Dashboard:** Searchable form list with status filtering (`All`, `Published`, `Drafts`), create, rename, duplicate (remapping question, option, and logic IDs), delete confirmation, and public share link copy.
- **Three-Panel Form Builder:**
  - Supports **8 question types**: Short Text, Long Text, Multiple Choice, Dropdown, Email, Number, Yes/No, and Rating (configurable min/max/labels).
  - Drag-and-drop question ordering, duplicate/delete with confirmation, debounced autosave with sequence protection, unsaved-change navigation guards, and **Undo/Redo** history (`Cmd/Ctrl+Z`, `Cmd/Ctrl+Shift+Z`, `Ctrl+Y`).
  - **Themes & Customization:** 5 presets (`minimal`, `light`, `dark`, `professional`, `colorful`), custom colors, fonts, button styles, border radius, gradients/background images, and toggleable Welcome & Thank-You screens.
  - **Visual Conditional Logic Editor:** Rule builder supporting `show`, `hide`, and `jump_to` actions with `AND`/`OR` combinators and cycle/reference validation.
- **Publishing & Immutable Versions:** Explicit lifecycle (`Draft`, `Published`, `Changes pending`, `Unpublished`). Publishing creates an immutable `FormVersionModel` snapshot; subsequent draft edits do not alter the live respondent form until republished.
- **Public Respondent Experience (`/forms/[id]`):** No login required for published forms. One-question-at-a-time conversational flow, keyboard navigation, conditional branching, required validation only on visible/reachable questions, idempotency protection, and deduplicated view/start event tracking.
- **Results & Analytics (`/forms/[id]/results`):**
  - **Form Performance:** Aggregate views, starts, submissions, completion rate, and average completion duration.
  - **Response Summary:** Version-aware, conditional-logic-aware question analytics (preserving deleted historical questions and splitting incompatible question versions), 3-answer text preview limit, search, and date filtering.
  - **Responses Table & Export:** Spreadsheet-style table with search, date-range filtering, sorting, individual response viewer, and UTF-8 CSV export with formula-injection neutralization.
- **Global App Appearance:** Navbar theme switcher (**Light**, **Dark**, **System** via `prefers-color-scheme`) persisted in `localStorage`, while keeping public respondent forms isolated to each form's own theme.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, Lucide React, Sonner |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2.x, bcrypt |
| **Database** | SQLite (with `PRAGMA foreign_keys=ON`) |
| **Testing** | Vitest (frontend unit tests), Pytest + FastAPI `TestClient` (backend integration tests) |

---

## System Architecture

```mermaid
flowchart LR
    B["Creator & Respondent Browsers"] -->|"Same-origin /api/* (Cookie + X-CSRF-Token)"| FE["Next.js on Vercel"]
    FE -->|"Route Handler Proxy (/api/[...path])"| BE["FastAPI on Render"]
    BE -->|"SQLAlchemy 2.x"| DB[("SQLite (typeform.db)")]
```

- **Frontend (`frontend/`)** renders the dashboard, builder, results, account settings, and public respondent pages. Authenticated requests send the `tf_session` cookie (`credentials: "include"`) and `X-CSRF-Token` header for state-changing requests.
- **Backend (`backend/`)** separates HTTP routing (`app/routers/`), validation schemas (`app/schemas/`), business logic (`app/services/`), and ORM persistence (`app/models/`).

---

## Project Directory Structure

```text
typeform-clone/
├── README.md
├── backend/
│   ├── .env.example
│   ├── pytest.ini
│   ├── requirements.txt
│   ├── app/
│   │   ├── database.py               # SQLAlchemy engine, foreign keys pragma, init_db()
│   │   ├── main.py                   # FastAPI app, CORS, security headers, 1 MB limit, /health
│   │   ├── seed.py                   # Idempotent sample data seeder
│   │   ├── models/
│   │   │   ├── user.py               # UserModel (users)
│   │   │   ├── session.py            # SessionModel (sessions)
│   │   │   ├── form.py               # FormModel (forms)
│   │   │   ├── form_version.py       # FormVersionModel (form_versions) & FormEventDedupModel
│   │   │   └── response.py           # ResponseModel (responses)
│   │   ├── routers/
│   │   │   ├── auth.py               # /api/auth/*
│   │   │   ├── forms.py              # /api/forms/* and /api/public/forms/*
│   │   │   └── responses.py          # /api/forms/{id}/responses* and /api/responses/*
│   │   ├── schemas/                  # Pydantic v2 request/response models
│   │   └── services/                 # auth_service, form_service, logic_service, response_service, rate_limit
│   └── tests/
│       └── test_api.py               # End-to-end API & security test suite
└── frontend/
    ├── .env.example
    ├── next.config.ts
    ├── package.json
    ├── tsconfig.json
    ├── vitest.config.ts
    └── src/
        ├── app/
        │   ├── layout.tsx            # AppearanceProvider, AuthProvider, FormsProvider, ToastProvider
        │   ├── globals.css           # Light/dark CSS variables & respondent theme isolation
        │   ├── page.tsx              # Workspace dashboard (/)
        │   ├── login/page.tsx        # Login (/login)
        │   ├── signup/page.tsx       # Signup (/signup)
        │   ├── account/page.tsx      # Account settings (/account)
        │   └── forms/[id]/
        │       ├── page.tsx          # Public respondent experience (/forms/[id])
        │       ├── edit/page.tsx     # Three-panel form builder (/forms/[id]/edit)
        │       └── results/page.tsx  # Results & analytics (/forms/[id]/results)
        ├── components/               # builder/, common/, dashboard/, providers/, respondent/, results/, ui/
        ├── data/mock-forms.ts        # Workspace placeholder list (MOCK_WORKSPACES)
        ├── lib/                      # api.ts, appearance.ts, builder-history.ts, form-theme.ts, logic-engine.ts, respondent-submission.ts, results-analytics.ts
        └── types/form.ts             # Shared TypeScript interfaces
```

---

## Database Schema & Relationships

```mermaid
erDiagram
    users ||--o{ sessions : "has"
    users ||--o{ forms : "owns"
    forms ||--o{ form_versions : "publishes"
    forms ||--o{ responses : "receives"
    forms ||--o{ form_event_dedup : "tracks"
    form_versions ||--o{ responses : "snapshots"

    users {
        string id PK
        string email UK
        string name
        string password_hash
        datetime created_at
    }
    sessions {
        string id PK
        string user_id FK
        string token_hash UK
        string csrf_token
        datetime expires_at
        datetime created_at
    }
    forms {
        string id PK
        string owner_id FK
        string title
        string description
        string status
        string accent_color
        json questions
        json settings
        json published_snapshot
        string published_version_id FK
        datetime published_at
        boolean has_unpublished_changes
        integer view_count
        integer start_count
        datetime created_at
        datetime updated_at
    }
    form_versions {
        string id PK
        string form_id FK
        integer version_number
        json snapshot
        datetime created_at
    }
    responses {
        string id PK
        string form_id FK
        string version_id FK
        json answers
        datetime started_at
        string idempotency_key
        datetime submitted_at
    }
    form_event_dedup {
        string id PK
        string form_id FK
        string visit_id
        string event_type
        datetime created_at
    }
```

- **Cascade Rules:** Deleting a user cascades to their sessions and forms. Deleting a form cascades to its `form_versions`, `responses`, and `form_event_dedup` rows. `forms.published_version_id` and `responses.version_id` use `ON DELETE SET NULL`.
- **Table Initialization:** `init_db()` runs on FastAPI startup (`lifespan`), calls `Base.metadata.create_all`, and applies non-destructive `ALTER TABLE` / backfill checks for SQLite.

---

## API Endpoint Documentation

### Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns `{"status": "ok"}` |

### Authentication (`/api/auth`)
| Method | Endpoint | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public (rate-limited) | Create user, set `tf_session` cookie, return user + `csrf_token` |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verify credentials, set `tf_session` cookie, return user + `csrf_token` |
| `POST` | `/api/auth/logout` | Cookie + CSRF | Delete current session and clear cookie |
| `GET` | `/api/auth/me` | Cookie | Return current authenticated user + `csrf_token` |
| `POST` | `/api/auth/change-password` | Cookie + CSRF | Verify current password, update hash, revoke all prior sessions, issue new session |

### Forms (`/api/forms` & `/api/public/forms`)
| Method | Endpoint | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `GET` | `/api/forms` | Cookie | List forms owned by the authenticated user |
| `POST` | `/api/forms` | Cookie + CSRF | Create a new form |
| `GET` | `/api/forms/{form_id}` | Cookie (Owner) | Get full editable form details |
| `PUT` | `/api/forms/{form_id}` | Cookie + CSRF (Owner) | Update form title, description, questions, theme, screens, logic, or status |
| `DELETE` | `/api/forms/{form_id}` | Cookie + CSRF (Owner) | Delete a form and its responses/versions |
| `POST` | `/api/forms/{form_id}/duplicate` | Cookie + CSRF (Owner) | Clone a form as a draft with remapped question, option, and logic IDs |
| `POST` | `/api/forms/{form_id}/publish` | Cookie + CSRF (Owner) | Create an immutable `FormVersionModel` snapshot and mark form `published` |
| `POST` | `/api/forms/{form_id}/unpublish` | Cookie + CSRF (Owner) | Set form status to `unpublished`, disabling public access while preserving responses |
| `GET` | `/api/public/forms/{form_id}` | Public | Fetch the active published snapshot for respondents (`404` if draft/unpublished) |
| `POST` | `/api/public/forms/{form_id}/events` | Public (rate-limited) | Record deduplicated `view` or `start` event per `(form_id, visit_id, event_type)` |

### Responses (`/api/forms/{id}/responses` & `/api/responses`)
| Method | Endpoint | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `POST` | `/api/forms/{form_id}/responses` | Public (rate-limited) | Validate answers against the published snapshot + conditional logic and store response |
| `GET` | `/api/forms/{form_id}/responses` | Cookie (Owner) | List all responses for a form (including snapshot metadata for historical versioning) |
| `GET` | `/api/forms/{form_id}/responses/export` | Cookie (Owner) | Export responses as UTF-8 CSV (supports `start_date`, `end_date`, `search`) |
| `GET` | `/api/responses/{response_id}` | Cookie (Owner) | Get an individual response by ID |

---

## Authentication & Authorization Overview

- **Sessions:** Passwords are hashed with `bcrypt`. Login/signup creates a random 32-byte token whose SHA-256 hash is stored in `sessions.token_hash` (7-day TTL) and sent in an `HttpOnly` cookie (`tf_session`).
- **CSRF Protection:** Each session has a 64-char hex `csrf_token` returned on `/signup`, `/login`, `/me`, and `/change-password`. Authenticated `POST`/`PUT`/`DELETE` requests require a matching `X-CSRF-Token` header.
- **Ownership:** All private form and response endpoints verify `form.owner_id == current_user.id` on the backend (`403 Forbidden` otherwise).
- **Cross-Origin Cookie Behaviour:** `backend/app/routers/auth.py` currently sets `tf_session` with `httponly=True`, `samesite="lax"`, and `secure=COOKIE_SECURE` (`false` by default). In local development (`localhost:3000` -> `localhost:8000`), `localhost` shares a site, so `SameSite=Lax` cookies work. In production across separate domains (e.g., `*.vercel.app` and `*.onrender.com`), browsers treat requests as cross-site and will not send `SameSite=Lax` cookies on `fetch(..., { credentials: "include" })` unless either a same-origin Next.js `/api/*` rewrite proxy is used or `SameSite=None` with `COOKIE_SECURE=true` is configured in the production preparation step. Production authentication should be verified after configuring that strategy.

---

## Public Respondent Flow

```mermaid
flowchart TD
    A["Open /forms/[id]"] --> B["GET /api/public/forms/[id]"]
    B -->|404 Draft/Unpublished| C["Form Not Found Screen"]
    B -->|200 Published Snapshot| D["Record deduplicated 'view' event"]
    D --> E{"Welcome screen enabled?"}
    E -->|Yes| F["Show Welcome Screen -> Click Start -> Record 'start'"]
    E -->|No| G["Record 'start' immediately"]
    F --> H["Show first reachable question"]
    G --> H
    H --> I["Evaluate conditional logic & validate visible required answer"]
    I -->|Next reachable question exists| H
    I -->|Last reachable question| J["POST /api/forms/[id]/responses (relevant answers only)"]
    J -->|201 Created| K["Thank-You / Submitted Screen"]
```

- Published forms are accessible without logging in.
- Public respondent pages keep their per-form theme isolated from the creator's Light/Dark app preference.

---

## Conditional Logic

- **Supported Actions:** `show`, `hide`, and forward `jump_to`.
- **Supported Operators:** `equals`, `not_equals`, `contains`, `greater_than`, `less_than`, `is_answered`, `is_not_answered`, combined with `AND` / `OR`.
- **Shared Determinism:** Both the frontend (`frontend/src/lib/logic-engine.ts`) and backend (`backend/app/services/logic_service.py`) traverse questions forward while maintaining an `effectiveAnswers` map containing only visible/reachable questions:
  - Hidden questions are skipped even if marked `required`.
  - Stale answers from hidden questions are excluded from downstream rule evaluation and stripped from submitted payloads.
  - Circular rules (`sourceIdx >= targetIdx` for `show`/`hide`, `targetIdx <= sourceIdx` for `jump_to`) and dangling question references are rejected on both client and server.

---

## Local Development Setup

### Prerequisites
- Node.js 20+ and npm
- Python 3.11+

### 1. Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Start the FastAPI server from the repository root:
```bash
PYTHONPATH=backend ./backend/venv/bin/uvicorn app.main:app --reload --port 8000
```

### Demo Data Seeding (Optional)

`backend/app/seed.py` is **idempotent** and **never overwrites existing user data**: it calls `init_db()` and checks for existing users, forms, and responses by email/ID before inserting.

Run from the repository root:
```bash
PYTHONPATH=backend ./backend/venv/bin/python -m app.seed
```

This initializes 3 sample forms (`Customer Onboarding Survey`, `Q4 Product Feedback & NPS`, `Design Sprint Workshop RSVP`), 2 sample responses, and a local development demo account (see `backend/app/seed.py` for local dev details; do not use default dev demo credentials in public production).

Swagger UI is available at `http://localhost:8000/docs`.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

---

## Environment Variables

### Backend (`backend/.env.example`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///<repo>/backend/typeform.db` | SQLAlchemy database connection string |
| `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed frontend origins |
| `COOKIE_SECURE` | `false` | Set to `true` when serving over HTTPS in production |

### Frontend (`frontend/.env.example`)
| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` (dev) / `""` (prod) | Direct backend URL for local dev; leave unset in production to use relative `/api/...` paths |
| `BACKEND_URL` | *(unset)* | Server-side only backend origin used by `frontend/src/app/api/[...path]/route.ts` to proxy `/api/*` requests in production |

---

## Testing & Verification Commands

### Backend Tests (Pytest)
```bash
PYTHONPATH=backend ./backend/venv/bin/pytest backend/tests/ -v
```

### Frontend Unit Tests, Lint, TypeScript & Build
```bash
npm --prefix frontend run test
npm --prefix frontend run lint
./frontend/node_modules/.bin/tsc -p frontend/tsconfig.json --noEmit
npm --prefix frontend run build
```

---

## Deployment Instructions (Vercel Frontend + Render FastAPI Backend + SQLite)

The production architecture pairs a **Vercel Next.js frontend** with a **Render FastAPI backend** backed by **SQLite**, connected through a same-origin Next.js API proxy (`/api/[...path]`).

### Database & Ephemeral Storage
- **Startup Initialization:** FastAPI's `lifespan` hook calls `init_db()` on startup, automatically creating SQLite tables (`Base.metadata.create_all`) if they do not exist.
- **Account Creation for Demo/Review:** Evaluators and reviewers should create their own account directly through `/signup` rather than relying on a pre-seeded demo account or hardcoded password.
- **Ephemeral Filesystem Warning:** Standard container hosting without a mounted persistent disk uses an ephemeral filesystem. Local SQLite data (`typeform.db`) **may reset** after hosting restarts, spin-downs, or redeployments. Do not rely on ephemeral local SQLite storage for durable production data.

### 1. Backend on Render (FastAPI + SQLite)
1. Create a **Web Service** on Render connected to this repository.
2. Set **Root Directory** to `backend`.
3. **Build Command:**
   ```bash
   pip install -r requirements.txt
   ```
4. **Start Command:**
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1
   ```
   *(Single worker `--workers 1` is required because `rate_limit.py` uses in-memory storage.)*
5. Configure environment variables:
   - `CORS_ORIGINS`: `https://<your-vercel-domain>.vercel.app`
   - `COOKIE_SECURE`: `true`
   - `DATABASE_URL`: `sqlite:///./typeform.db` (default path inside `backend/` if omitted)

### 2. Frontend on Vercel (Next.js)
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. **Framework Preset:** Next.js.
3. **Build Command:** `npm run build` (default).
4. Configure environment variables:
   - `BACKEND_URL`: `https://<your-render-service>.onrender.com` *(server-side only; do not prefix with `NEXT_PUBLIC_`)*
   - Leave `NEXT_PUBLIC_API_URL` unset (or empty) in production so browser API calls use relative `/api/...` paths. For local development, keep `NEXT_PUBLIC_API_URL=http://localhost:8000` in `frontend/.env.local`.
5. Deploy.

### Selected Same-Origin Authentication Approach (Next.js Route Handler Proxy)
When frontend (`*.vercel.app`) and backend (`*.onrender.com`) are hosted on separate domains, `SameSite=Lax` cookies in `backend/app/routers/auth.py` are blocked by browsers on direct cross-origin requests.

To preserve `SameSite=Lax` + `HttpOnly` + `Secure` cookies and `X-CSRF-Token` validation without exposing backend URLs or using cross-origin cookie workarounds:
1. **Relative `/api` paths in `frontend/src/lib/api.ts`:** `resolveApiBaseUrl()` uses relative `/api/...` paths in production when `NEXT_PUBLIC_API_URL` is unset, while keeping `http://localhost:8000` for local development.
2. **Server-side `BACKEND_URL` proxy in `frontend/src/app/api/[...path]/route.ts`:** Proxies `/api/:path*` → `${process.env.BACKEND_URL}/api/:path*` at request runtime so browser requests go to `https://<your-vercel-domain>.vercel.app/api/*` (same-origin), forwarding `Cookie`, `X-CSRF-Token`, `Set-Cookie`, query parameters, and response bodies.

Cookie and CSRF header forwarding is implemented and unit-tested in the Route Handler proxy, while the complete end-to-end authentication lifecycle (signup, login, session persistence across refresh, authenticated requests, and logout) still requires live browser verification after deploying to Vercel and Render.

### Post-Deployment Verification Checklist
After configuring production routing/cookies and deploying both services, verify end-to-end:
- [ ] `GET https://<your-render-service>.onrender.com/health` returns `200 {"status": "ok"}`.
- [ ] **Signup and login** succeed in the deployed frontend and persist across a page refresh.
- [ ] **Create and publish a form** from the workspace dashboard and builder.
- [ ] **Open the public form** (`/forms/<id>`) in an **incognito/private browser window** without logging in.
- [ ] **Submit a response without authentication** and confirm the thank-you/submitted screen appears.
- [ ] **Verify the response** appears in the creator's Results & Analytics tabs.
- [ ] **Export CSV** from the Responses tab and verify the downloaded file contains the submitted answers.

---

## Known Limitations

- **Workspace Selector Placeholder:** The workspace switcher in `DashboardHeader` (`MOCK_WORKSPACES` in `frontend/src/data/mock-forms.ts`) is a frontend-only placeholder; backend forms are scoped directly to `owner_id`.
- **SQLite Ephemeral Storage:** Hosting platforms without a persistent disk use ephemeral filesystems, so local SQLite data may reset after container restarts or redeployments.
- **In-Memory Rate Limiter:** `rate_limit.py` stores counters in process memory (requires single-worker execution and resets on restart).
- **Same-Origin Proxy Dependency:** `auth.py` sets `samesite="lax"` on `tf_session`, so production deployments across separate Vercel and Render domains rely on the Next.js `/api/[...path]` proxy (`BACKEND_URL`) to keep auth requests same-origin.
- **No Automated Browser E2E Suite:** Frontend verification currently covers Vitest unit tests, ESLint, TypeScript, and `next build` rather than Playwright/Cypress browser tests.
