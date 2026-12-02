# 7Story Event DJ — Backend API

Node.js, Express, and PostgreSQL backend powering the **7Story Event DJ** website and Admin Portal.

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 4
- **Database:** PostgreSQL (`pg` connection pool)
- **Authentication:** JWT (`jsonwebtoken`) + password hashing (`bcryptjs`)
- **Security:** `helmet`, `cors`, `express-rate-limit`

---

## Project Structure

```text
backend/
├── database/
│   ├── schema.sql               # Full PostgreSQL database schema
│   └── migration_phase2.sql     # Phase 2 tables (CMS, Bookings, Quotations) & seed media
├── src/
│   ├── config/
│   │   └── db.js                # PostgreSQL connection pool & query helper
│   ├── controllers/             # HTTP request/response handlers
│   │   ├── adminController.js
│   │   ├── bookingController.js
│   │   ├── cmsController.js
│   │   ├── enquiryController.js
│   │   └── quotationController.js
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT Bearer token verification
│   │   ├── errorHandler.js      # 404 and centralized error handlers
│   │   └── validator.js         # Contact enquiry validation & sanitization
│   ├── routes/                  # Express route definitions
│   │   ├── adminRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── cmsRoutes.js
│   │   ├── enquiryRoutes.js
│   │   └── quotationRoutes.js
│   ├── services/                # Business logic & parameterized SQL queries
│   │   ├── adminService.js
│   │   ├── bookingService.js
│   │   ├── cmsService.js
│   │   ├── enquiryService.js
│   │   └── quotationService.js
│   ├── app.js                   # Express middleware, CORS, and route mounting
│   └── server.js                # Server entry point, DB startup check, graceful shutdown
├── .env.example                 # Environment variable template
├── package.json
└── README.md
```

---

## How It Works

1. **Startup (`src/server.js`):**
   - Loads environment variables via `dotenv`.
   - Verifies the PostgreSQL connection (`SELECT NOW(), current_database()`) before opening port `5001` (or `PORT`).
   - Registers `SIGINT` and `SIGTERM` handlers for graceful HTTP server and DB pool shutdown.
2. **Request Pipeline (`src/app.js`):**
   - Applies `helmet` security headers and `cors` origin checks (allows any `localhost`/`127.0.0.1` port in non-production, or origins listed in `CORS_ORIGIN`).
   - Parses JSON and URL-encoded payloads (limit `100kb`).
   - Routes requests under `/api/*` and delegates unmatched routes or errors to `notFoundHandler` / `errorHandler`.
3. **Database Layer (`src/config/db.js` & `src/services/*`):**
   - Uses a shared `pg.Pool` (`max: 10`) and parameterized SQL queries (`$1`, `$2`, ...) to prevent SQL injection.
4. **Authentication & Rate Limiting:**
   - Public `POST /api/enquiries` and `POST /api/admin/login` are rate-limited (`10` requests per `15` minutes per IP).
   - Protected routes require `Authorization: Bearer <token>` verified by `authenticateAdmin`.

---

## Database Setup (PostgreSQL / DBeaver)

1. Create the database in PostgreSQL (or via DBeaver):
   ```sql
   CREATE DATABASE seven_story_db;
   ```
2. Run the schema file against `seven_story_db`:
   ```bash
   psql -U <your_pg_user> -d seven_story_db -f backend/database/schema.sql
   ```
   Optionally run `backend/database/migration_phase2.sql` to also insert the initial gallery and video seed rows.
3. Tables created:
   - `enquiries` — Contact form submissions (`PENDING`, `CONTACTED`, `BOOKED`, `ARCHIVED`)
   - `admin_users` — Admin login accounts (`password_hash` stored using `bcryptjs`)
   - `gallery_items` — Dynamic gallery photos, categories, captions, and sort order
   - `video_items` — Dynamic video showcase entries, categories, and durations
   - `bookings` — Scheduled events, venue details, conflict checks, and payment balances
   - `quotations` — Itemized quotes (`items` stored as `JSONB`), discounts, advance, and balance

> **Note:** To create an admin account in `admin_users`, generate a bcrypt hash and insert a row with `username`, `email`, and `password_hash`.

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and update values for your environment:

```env
PORT=5001
NODE_ENV=development
DATABASE_URL=postgresql://<user>:<password>@localhost:5432/seven_story_db
CORS_ORIGIN=http://localhost:5173,http://localhost:5174,http://localhost:3000
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d
```

For the React frontend (root `.env`), set:

```env
VITE_API_BASE_URL=http://localhost:5001/api
```

---

## Running Locally

From `backend/`:

```bash
npm install
npm run dev      # Development with nodemon
# or
npm start        # Production start
```

Or from the project root directory:

```bash
npm run server:dev   # node --watch backend/src/server.js
# or
npm run server       # node backend/src/server.js
```

Health check endpoint: `GET http://localhost:5001/api/health`

---

## API Reference

### Health Check
- `GET /api/health` — Returns service status (`UP`) and timestamp.

### Enquiries (`/api/enquiries`)
- `POST /api/enquiries` — Public. Validates (`name`, `email`, optional 10-digit `phone`, `subject`, `message`), rate-limited, saves with status `PENDING`.
- `GET /api/enquiries` — Lists enquiries with optional `?limit=20&offset=0&status=PENDING`.
- `GET /api/enquiries/:id` — Fetches a single enquiry by ID.

### Admin Auth & Management (`/api/admin`)
- `POST /api/admin/login` — Public (rate-limited). Accepts `{ username, password }` (username or email) and returns a JWT `token` and `admin` profile.
- `GET /api/admin/me` — Protected. Returns the authenticated admin profile.
- `GET /api/admin/stats` — Protected. Returns counts (`total`, `pending`, `contacted`, `booked`, `archived`).
- `PATCH /api/admin/enquiries/:id/status` — Protected. Updates status (`PENDING`, `CONTACTED`, `BOOKED`, `ARCHIVED`).
- `DELETE /api/admin/enquiries/:id` — Protected. Deletes an enquiry.

### Dynamic Media CMS (`/api/cms`)
- `GET /api/cms/gallery` — Public. Lists active gallery items (`?category=...&all=true` to include inactive items).
- `POST /api/cms/gallery` — Protected. Adds a gallery photo (`image_url` required).
- `PUT /api/cms/gallery/:id` — Protected. Updates photo metadata, `display_order`, or `is_active`.
- `DELETE /api/cms/gallery/:id` — Protected. Deletes a gallery photo.
- `GET /api/cms/videos` — Public. Lists active video items (`?category=...&all=true`).
- `POST /api/cms/videos` — Protected. Adds a video (`title` and `video_url` required).
- `PUT /api/cms/videos/:id` — Protected. Updates video metadata or visibility.
- `DELETE /api/cms/videos/:id` — Protected. Deletes a video item.

### Bookings & Calendar (`/api/bookings` — All Protected)
- `GET /api/bookings` — Lists bookings with optional filters (`startDate`, `endDate`, `status`, `search`).
- `GET /api/bookings/conflicts?date=YYYY-MM-DD` — Checks for existing `CONFIRMED` or `TENTATIVE` bookings on that date (`excludeId` optional).
- `POST /api/bookings` — Creates a booking, auto-calculates `balance_due`, and marks linked `enquiry_id` as `BOOKED`.
- `PUT /api/bookings/:id` — Updates booking details and recalculates `balance_due`.
- `DELETE /api/bookings/:id` — Deletes a booking.

### Quotations (`/api/quotations` — All Protected)
- `GET /api/quotations` — Lists quotations with optional `status` and `search`.
- `GET /api/quotations/next-number` — Generates the next sequential reference (e.g. `7S-2026-001`).
- `GET /api/quotations/:id` — Fetches a single quotation by ID.
- `POST /api/quotations` — Creates a quotation (`client_name` required) and calculates `subtotal`, `tax_amount`, `total_amount`, and `balance_amount`.
- `PUT /api/quotations/:id` — Updates quotation fields or status (`DRAFT`, `SENT`, `ACCEPTED`, `DECLINED`).
- `DELETE /api/quotations/:id` — Deletes a quotation.
