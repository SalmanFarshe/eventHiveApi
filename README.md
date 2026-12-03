# EventHive API

A modular backend REST API for managing community events, ticket reservations with real-time seat inventory, and role-based access control built with **Node.js**, **TypeScript**, **Express 5**, **PostgreSQL (`pg` Pool)**, and **Zod**.

---

## Submission Links

- **Live Deployment:** https://eventhive-api-sable.vercel.app
- **GitHub Repository:** `https://github.com/SalmanFarshe/eventHiveApi` *(update with your repo link)*
- **Technical Interview Video:** `https://drive.google.com/drive/folders/132Tqh1n1NICKcrs8YspPAjgZ61AzgDIO?usp=sharing` *(update with your public Drive/YouTube link)*

---

## Tech Stack

- **Runtime:** Node.js (LTS)
- **Language:** TypeScript (`strict: true`)
- **Framework:** Express 5.x
- **Database:** PostgreSQL (`pg.Pool` with parameterized queries `$1, $2` and SQL transactions)
- **Authentication:** `bcrypt` password hashing & `jsonwebtoken` (JWT)
- **Validation:** `zod`

---

## Project Structure

```text
eventhive-api/
├── api/
│   └── index.ts
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── schema.sql
│   ├── config/
│   │   ├── db.ts
│   │   └── env.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── validate.middleware.ts
│   ├── types/
│   │   └── express.d.ts
│   ├── utils/
│   │   ├── appError.ts
│   │   └── sendResponse.ts
│   └── modules/
│       ├── auth/
│       ├── event/
│       └── booking/
├── .env.example
├── package.json
├── tsconfig.json
└── vercel.json
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   PORT=3000
   DATABASE_URL=postgresql://username:password@host:5432/database?sslmode=require
   JWT_SECRET=your_jwt_secret_key
   JWT_EXPIRES_IN=7d
   ```

3. **Initialize the database:**
   Run the SQL statements in `src/schema.sql` against your PostgreSQL database (`users`, `events`, `bookings`).

4. **Start the server:**
   ```bash
   # Development
   npm run dev

   # Production build & start
   npm run build
   npm start
   ```

---

## Authentication Header

Protected routes accept either header format:
- `Authorization: Bearer <JWT_TOKEN>`
- `Authorization: <JWT_TOKEN>`

---

## API Endpoints

### Health Check
- `GET /` — Verify API status

### Auth Module
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register user (`attendee` default or `organizer`) |
| `POST` | `/api/v1/auth/login` | Public | Login and receive JWT token & user info |

### Events Module
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/events` | `organizer` | Create event (`available_seats` initialized to `total_seats`) |
| `GET` | `/api/v1/events` | Public | List events (newest first), supports `?search=` (`ILIKE` on `title`/`description`) |
| `GET` | `/api/v1/events/:id` | Public | Get single event with `organizer` details |
| `PATCH` | `/api/v1/events/:id` | `organizer` (owner) | Update event fields; recalculates `available_seats` when `total_seats` changes |
| `DELETE` | `/api/v1/events/:id` | `organizer` (owner) | Delete event (blocked if confirmed bookings exist; cascades cancelled ones) |

### Bookings Module
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets (blocks own event, past events, or insufficient seats) |
| `GET` | `/api/v1/bookings` | Authenticated | Get logged-in user's bookings (newest first) with nested `event` details |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated (owner) | Cancel booking before event date and restore `available_seats` |
