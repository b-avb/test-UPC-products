# UPC Product Catalog

Full-stack web application for importing, browsing, and managing a UPC-A product catalog with role-based JWT authentication.

## Tech Stack

- **Database**: PostgreSQL 16 (Docker Compose)
- **Backend (`monorepo/api`)**: Node.js 22, NestJS 11, TypeScript, Prisma 6, JWT (`HS256`), `bcrypt`
- **Frontend (`monorepo/web`)**: React 19, Next.js 16 (App Router), TypeScript, Tailwind CSS 4

## Repository Structure

```text
.
├── data/
│   └── productos.csv         # Source CSV dataset for initial import
├── docker-compose.yml        # PostgreSQL 16 (+ optional Adminer profile)
├── ia/                       # AI prompts and step-by-step plans log
└── monorepo/
    ├── api/                  # NestJS REST API & CSV loader CLI (port 3000)
    └── web/                  # Next.js App Router web client (port 3001)
```

---

## 1. Prerequisites & Running from Scratch

### Prerequisites

- **Node.js 22** (`v22.x` LTS) and **npm** (`v10+`)
- **Docker** and **Docker Compose** (v2)
- Ensure local ports `5432` (PostgreSQL), `3000` (API), and `3001` (Web) are free

### Step-by-Step Setup

#### Step 1 — Start PostgreSQL 16

From the repository root:

```bash
docker compose up -d db
```

*(Optional)* To also start Adminer on `http://localhost:8080`:

```bash
docker compose --profile tools up -d
```

#### Step 2 — Configure Environment Files

`.env` files are git-ignored and never committed to the repository. Create them from their `.env.example` templates:

```bash
cp monorepo/api/.env.example monorepo/api/.env
cp monorepo/web/.env.example monorepo/web/.env
```

Update `JWT_SECRET` in `monorepo/api/.env` with a strong secret value before starting the API.

#### Step 3 — Install Dependencies, Run Migrations, Load CSV & Start the API

```bash
cd monorepo/api
npm install
npm run db:migrate
npm run load
npm run start:dev
```

The API will listen on `http://localhost:3000`.

#### Step 4 — Install Dependencies & Start the Web App

In a second terminal:

```bash
cd monorepo/web
npm install
npm run dev
```

Open `http://localhost:3001` in your browser.

---

## 2. Initial CSV Load (`npm run load`)

Run the idempotent initial data loader from `monorepo/api`:

```bash
cd monorepo/api
npm run load
```

What `npm run load` does inside a database transaction:

1. Reads `data/productos.csv` preserving physical line numbers and raw lines.
2. Resolves each subcategory's canonical category by majority occurrence across non-duplicate 9-column rows (rejecting mismatches and ties).
3. Validates every row (exact duplicate lines, 9-column structure, required fields, 12-digit numeric UPC + UPC-A check digit, collisions against previously loaded rows, strict `YYYY-MM-DDTHH:mm:ssZ` calendar dates, and warnings for empty descriptions or `UpdatedDate < DateAdded`).
4. Creates missing categories and subcategories, inserts new valid products **without overwriting existing products** on re-runs, replaces `import_rows` with the latest execution audit log, and seeds default users (`bcrypt` cost `10`).

### Expected Summary Output (First Run)

```text
============================================================
CSV Initial Load Summary
============================================================
Rows read:              120
Rows added (inserted):  108 (valid in CSV: 108, already in DB: 0)
Categories in DB:       5
Subcategories in DB:    17
Products in DB:         108
------------------------------------------------------------
Rows with issues or warnings (14):
  - Line 11 [REJECTED] (Id=101, UPC=731135748917): UpcCode "731135748917" repetido: choca con la línea 10 previamente cargada.
  - Line 17 [DUPLICATE_LINE] (Id=2, UPC=778100434956): Línea duplicada idéntica a la línea 3; no se carga.
  - Line 32 [REJECTED] (Id=103, UPC=null): UpcCode debe tener exactamente 12 dígitos numéricos (valor recibido: "10433218194").
  - Line 39 [REJECTED] (Id=104, UPC=null): UpcCode debe tener exactamente 12 dígitos numéricos (valor recibido: "4.24E+11").
  - Line 45 [REJECTED] (Id=105, UPC=null): UpcCode debe tener exactamente 12 dígitos numéricos (valor recibido: "32871O122691").
  - Line 49 [REJECTED] (Id=106, UPC=600133890832): UpcCode "600133890832" tiene un dígito verificador UPC-A inválido.
  - Line 76 [LOADED_WITH_WARNING] (Id=111, UPC=276483503059): UpcDescription está vacío; se guarda como null.
  - Line 81 [REJECTED] (Id=112, UPC=166978480180): La subcategoría LAC-LEC pertenece a la categoría LAC, pero la fila indica BEB.
  - Line 86 [REJECTED] (Id=113, UPC=451462704829): El campo CategoryCode es obligatorio.
  - Line 91 [REJECTED] (Id=114, UPC=814893252886): El campo SubCategoryCode es obligatorio.
  - Line 101 [REJECTED] (Id=115, UPC=911718227828): DateAdded no corresponde a una fecha real del calendario (valor recibido: "2026-02-30T10:00:00Z").
  - Line 106 [REJECTED] (Id=116, UPC=489638346573): DateAdded debe tener el formato YYYY-MM-DDTHH:mm:ssZ (valor recibido: "15/03/2026 10:00").
  - Line 111 [LOADED_WITH_WARNING] (Id=117, UPC=871331509834): UpdatedDate (2026-01-05T09:00:00Z) es anterior a DateAdded (2026-06-20T10:00:00Z); se guarda tal cual.
  - Line 116 [REJECTED] (Id=118, UPC=null): La fila debe tener exactamente 9 columnas y tiene 10.
============================================================
```

*(Running `npm run load` a second time reports `Rows added (inserted): 0 (valid in CSV: 108, already in DB: 108)` without duplicating any records.)*

---

## 3. Environment Variables

> **Important**: `.env` files are ignored by Git (`.gitignore`) and must never be committed. Always initialize them by copying each app's `.env.example` file.

### Backend (`monorepo/api/.env`)

| Variable | Example (`monorepo/api/.env.example`) | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port exposed by the NestJS API |
| `DATABASE_URL` | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | PostgreSQL 16 connection string |
| `SEED_ADMIN_PASSWORD` | `Admin123!` | Initial password hashed (`bcrypt` cost `10`) for `admin@prueba.local` |
| `SEED_MANAGER_PASSWORD` | `Manager123!` | Initial password hashed (`bcrypt` cost `10`) for `manager@prueba.local` |
| `JWT_SECRET` | `change-this-jwt-secret-in-env` | Required secret used to sign/verify `HS256` JWTs (no default fallback) |
| `WEB_ORIGIN` | `http://localhost:3001` | Required allowed origin for strict CORS |

### Frontend (`monorepo/web/.env`)

| Variable | Example (`monorepo/web/.env.example`) | Description |
| --- | --- | --- |
| `PORT` | `3001` | Port used by the Next.js server |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3000` | Base URL consumed by the centralized API client |

---

## 4. Test Users & `curl` Login Example

`npm run load` creates two default users:

| Email | Default Password | Role | Permissions |
| --- | --- | --- | --- |
| `admin@prueba.local` | `Admin123!` | `admin` | Full access (query, create, edit, and delete products) |
| `manager@prueba.local` | `Manager123!` | `manager` | Read-only access (queries only; `403 Forbidden` on `POST`, `PUT`, `DELETE`) |

### Login Request (`curl`)

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@prueba.local",
    "password": "Admin123!"
  }'
```

Response (`200 OK`, `HS256` JWT carrying `{ id, email, role }`, valid for `8h`):

```json
{
  "accessToken": "<jwt-token>"
}
```

### Authenticated Request Example (`Authorization: Bearer`)

All protected endpoints accept the JWT **only** via the `Authorization: Bearer <token>` header:

```bash
curl http://localhost:3000/products \
  -H "Authorization: Bearer <jwt-token>"
```

---

## 5. API Endpoints & Running Tests

### Endpoints Reference

| Method | Path | Access | Description & Key Status Codes |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Checks API status and runs `SELECT 1` on PostgreSQL (`200` healthy, `503` if DB is unreachable) |
| `POST` | `/auth/login` | Public | Authenticates with `{ email, password }` and returns `{ accessToken }` (`200`, `401` invalid credentials) |
| `GET` | `/categories` | `admin`, `manager` | Lists all categories ordered by `code` (`200`, `401`) |
| `GET` | `/categories/:categoryCode/subcategories` | `admin`, `manager` | Lists subcategories for `:categoryCode` (`200`, `404` if category does not exist) |
| `GET` | `/products` | `admin`, `manager` | Lists all products with UTC timestamps formatted `YYYY-MM-DDTHH:mm:ssZ` (`200`) |
| `GET` | `/products/:id` | `admin`, `manager` | Returns full product details (`200`, `404` if not found) |
| `POST` | `/products` | `admin` only | Creates a product (`201`, `400` validation/category mismatch, `403` manager, `409` duplicate `upcCode`) |
| `PUT` | `/products/:id` | `admin` only | Updates a product (`200`, `400`, `403` manager, `404` not found, `409` duplicate `upcCode`) |
| `DELETE` | `/products/:id` | `admin` only | Deletes a product (`204`, `403` manager, `404` not found) |

> Unhandled server errors return `500` with `{ statusCode: 500, message: "Internal server error.", errorId: "<uuid>" }`, logging full stack details exclusively on the server.

### Running Tests & Checks

Run the API unit and HTTP traceability test suites:

```bash
cd monorepo/api
npm test
```

With coverage, lint, and production build checks:

```bash
# Backend
cd monorepo/api
npm run test:cov
npm run lint
npm run build

# Frontend
cd ../web
npm run lint
npm run build
```

## Assumptions and decisions

Some requirements in the brief were implemented differently on purpose, because following them literally would create security or data-integrity problems.

| Brief asks for | Implemented | Why |
|---|---|---|
| `GET /auth/login?username=&password=` | `POST /auth/login` with a JSON body | Credentials in a URL end up in logs and browser history |
| Front-end sends `JWT_SECRET` (`X-Jwt-Secret`) | The secret lives only in the API | A secret in the browser is public, so anyone could sign an admin token |
| Token that never expires | Expires after 8 hours | A leaked token stops working |
| 401 says whether the user or the password is wrong | Same message for both cases | Prevents discovering which emails are registered |
| Token in the body for create, edit and delete | Always `Authorization: Bearer` | One mechanism, checked by one global guard |
| `GET /products/:id/delete` | `DELETE /products/:id` | A GET that deletes can be triggered by a link preview or prefetch |
| Front-end sends the audit fields | The API sets them from the token and the server time, and rejects client values ​​(400) | Nobody can fake who changed a record or when |
| Front-end downloads all products to check duplicates | The API returns 409, also for concurrent inserts caught by the unique index | Downloading everything does not scale and cannot prevent roots |
| 500 responses include the full technical error | Generic message plus an `errorId`, with the detail only in the server log | Avoids exposing internals; support finds the error by its id |
| CORS from any origin | Only `WEB_ORIGIN` | Other sites cannot call the API from a logged-in user's browser |
| Passwords readable from the database | bcrypt hashes | Passwords must never be recoverable; the right flow is a reset |
| UPC stored as a number | `varchar(12)` with a CHECK for exactly 12 digits | A number drops leading zeros: `010433218194` (Id 102) and `10433218194` (Id 103) would collide |
| Load every row as it comes | Every row is stored in `import_rows` with its status and messages; only valid rows become products | No row is lost and the catalog stays consistent |
| Load exposed as an endpoint without a token | CLI command `npm run load` | An open endpoint lets anyone trigger the load |
| Commit the `.env` file | A `.env.example` per app | Avoid committing secrets |

Other assumptions:

- The CSV has no category–subcategory table, so a subcategory belongs to the category it appears with most often. Rows that pair it with another category are rejected.
- The CSV `Id` is informational. Id 50 appears twice with different products and both are loaded; the business key is the UPC.
- Rows with an empty description or an `UpdatedDate` earlier than `DateAdded` are loaded with a warning. Correcting them would mean inventing data.
- The load is idempotent and never overwrites existing products, so running it again does not undo changes made in the app.
- Categories have no name because the CSV only provides codes and category CRUD is out of scope.
- `addedBy` and `modifiedBy` are stored as text (the user's email) because the users in the CSV do not exist in the system.
- The token is kept in `localStorage` as the brief requires. An httpOnly cookie would be safer against XSS.
- No pagination: the brief asks to list all products and the catalog has 108. For a larger catalog, `GET /products` would accept `page` and `pageSize` and the table would paginate.
- The API uses the `test` user from the provided docker-compose. In production it would use a least-privilege database role, with a separate user for migrations.
