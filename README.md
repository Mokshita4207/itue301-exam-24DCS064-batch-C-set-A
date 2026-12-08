# SwiftParcel Courier Booking & Tracking System

**Course / Exam:** ITUE301 Practical Examination — Batch C, Set A  
**Author:** Mokshita Pandit (`24DCS064`)  
**Repository:** https://github.com/Mokshita4207/itue301-exam-24DCS064-batch-C-set-A

## 1. Overview

SwiftParcel is a full-stack Courier Booking & Tracking System built for the ITUE301 (Set A) practical examination. Customers can register, log in, book parcels from operational courier hubs with live rupee fare estimation, view and filter their shipments, and cancel eligible bookings. Courier agents can advance parcel delivery stages sequentially and toggle hub operational availability.

## 2. Technology Stack

- **Frontend:** React.js 18, Vite 6, React Router DOM 6, Context API, Fetch API
- **Backend:** Node.js, Express.js 4
- **Database:** MongoDB + Mongoose 8
- **Authentication:** `jsonwebtoken` (JWT) + `bcrypt`
- **Caching:** `node-cache`
- **Asynchronous Processing:** Node.js `EventEmitter`

## 3. Features

- **JWT Authentication & Role-Based Access Control:** Public registration (forces `customer` role) and login issuing 1-hour JWTs (`id`, `role`), `bcrypt` password hashing, and protected customer/agent routes.
- **Parcel Booking & Live Fare Calculation:** Controlled React booking form deriving live fare during render (`₹50 + ₹20 × weightKg`, `× 1.5` for express, rounded to nearest rupee) alongside authoritative server-side computation.
- **My Parcels & Client-Side Filtering:** Fetches customer parcels once on mount (`GET /api/v1/parcels/my`), displays status badges and `EXPRESS` tags via presentational `ParcelCard` components, supports client-side status filtering, and updates cancelled parcels in state without refetching.
- **Lazy-Loaded Agent Panel:** Code-split using `React.lazy` and `Suspense` (`"Loading agent tools…"`) for sequential parcel status progression (`booked → in-transit → out-for-delivery → delivered`) and hub management.
- **In-Memory Hub Caching:** `node-cache` (60-second TTL, key `hubs:all`) on `GET /api/v1/hubs` with `X-Cache: MISS | HIT` headers and automatic cache invalidation on `PATCH /api/v1/hubs/:id`.
- **Asynchronous EventEmitter Notifications:** Non-blocking `parcel-booked` event emitted after saving a parcel; HTTP `201` returns immediately while a 2-second simulated notification runs asynchronously.

## 4. Complete Folder Structure

```text
adwf_ex/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   ├── seedHubs.js
│   │   └── seedUsers.js
│   ├── tests/api.test.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/api.js
│   │   ├── styles/index.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── screenshots/
│   └── 01-my-parcels.png
├── .env.example
├── .gitignore
├── 24DCS064_SetA_Report.pdf
└── README.md
```

## 5. Prerequisites

- Node.js v18+ (tested on Node.js v24.18.0) and npm
- MongoDB Community Server (tested on MongoDB 8.2 running on `127.0.0.1:27017`) or MongoDB Atlas

## 6. Installation Instructions

```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

## 7. Environment Variable Configuration

Create `backend/.env` from `backend/.env.example`:
```env
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=replace_with_strong_secret_key
PORT=5000
```

Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000
```

> Do not commit real `.env` files. Both `.gitignore` and startup env validation protect secrets.

## 8. MongoDB Configuration & Seed Instructions

Ensure the MongoDB service is running on `127.0.0.1:27017`, then seed the courier hubs (3 operational hubs + 1 non-operational hub):

```bash
cd backend
node scripts/seedHubs.js
```

## 9. Run Commands

**Start Backend (`http://localhost:5000`):**
```bash
cd backend
npm start
# or: node server.js
```

**Start Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

**Production Frontend Build:**
```bash
cd frontend
npm run build
```

## 10. API Endpoint Documentation

| Method | Endpoint | Access | Expected Responses |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | `201` customer created (`role: "customer"`), `400` invalid password, `409` duplicate email |
| `POST` | `/api/v1/auth/login` | Public | `200` `{ token, customer }`, `400` missing fields, `401` invalid credentials |
| `GET` | `/api/v1/hubs` | Public | `200` `{ hubs }` with `X-Cache: MISS` or `HIT` |
| `PATCH` | `/api/v1/hubs/:id` | Agent (`Bearer JWT`) | `200` updated hub (clears `hubs:all` cache), `401`/`403`, `404` not found |
| `POST` | `/api/v1/parcels` | Customer (`Bearer JWT`) | `201` `{ parcel }` with server-computed charge & `SP...` trackingId, `400` validation/inactive hub/CastError |
| `GET` | `/api/v1/parcels/my` | Customer (`Bearer JWT`) | `200` `{ parcels }` sorted newest first with `originHubId` populated |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only (`Bearer JWT`) | `200` cancelled parcel, `400` not `booked`, `403` non-owner, `404` not found |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent (`Bearer JWT`) | `200` updated parcel, `400` invalid transition in `FLOW`, `403` non-agent, `404` not found |

## 11. Sample Test Customer & Agent Setup

Run the sample user seed script to create local test accounts in MongoDB:

```bash
cd backend
node scripts/seedUsers.js
```

Configured test credentials created by `seedUsers.js`:
- **Customer:** `moksita.pandit@swiftparcel.in` / `Swift@123` (`Moksita Pandit`, role: `customer`)
- **Agent:** `agent@swiftparcel.in` / `Agent@123` (`SwiftParcel Operations Agent`, role: `agent`)

*(Customers can also self-register directly via the Register tab on `/` or `POST /api/v1/auth/register`.)*

## 12. Richardson Maturity Model

This API conforms to **Level 2 (HTTP Verbs & Status Codes)**: it models distinct resource URIs (`/api/v1/hubs`, `/api/v1/parcels/my`, `/api/v1/parcels/:id/cancel`) and pairs them with standard HTTP methods (`GET`, `POST`, `PATCH`) and accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not embed HATEOAS hypermedia links in JSON responses, so it does not claim Level 3.

## 13. Lazy Loading Bundle-Size Comparison

Measured from `npm run build` (`vite build`) in `frontend/`:

| Build Configuration | Main JS Bundle | Separate `AgentPanel` Chunk |
|---|---|---|
| Before Lazy Loading (static import) | `187.58 kB` (`gzip: 59.97 kB`) | None (bundled in main) |
| After Lazy Loading (`React.lazy` + `Suspense`) | `184.59 kB` (`gzip: 59.67 kB`) | `4.42 kB` (`gzip: 1.68 kB`) |

Verified in headless Google Chrome under Slow 3G throttling: `AgentPanel-kjrmveQu.js` is not requested on `/` and downloads only after navigating to `/agent`.

## 14. Cache Performance Measurements (`GET /api/v1/hubs`)

Measured directly against the running Express + MongoDB backend:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1 | `47.77` | `3.38` |
| 2 | `24.15` | `3.80` |
| 3 | `25.47` | `2.32` |
| **Average** | **`32.46 ms`** | **`3.17 ms`** |

Serving `GET /api/v1/hubs` from `node-cache` reduced average response latency from `32.46 ms` to `3.17 ms` (~10.2× faster) by avoiding repeated MongoDB reads.

## 15. EventEmitter Asynchronous Execution

`backend/events/parcelEvents.js` exports one shared `ParcelEventEmitter` instance, and `backend/listeners/notificationListener.js` registers the `parcel-booked` listener once at server startup. When `POST /api/v1/parcels` persists a parcel, it emits `parcel-booked` and immediately sends HTTP `201` without awaiting the 2-second `setTimeout` notification. Observed backend logs confirm `POST` completes in a few milliseconds before `[NOTIFY] done`:

```text
[NOTIFY] start | 2026-12-08T08:57:21.942Z | trackingId=SP1796720241937399 | destination=Pune | email=test_cust_1796720241210@swiftparcel.test
[POST] /api/v1/parcels 201 6.64 ms
[NOTIFY] done  | 2026-12-08T08:57:23.955Z | trackingId=SP1796720241937399 | email=test_cust_1796720241210@swiftparcel.test
```

## 16. Multi-Instance Scaling Analysis

When SwiftParcel runs across three backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent because each Node process holds its own private RAM cache—a `PATCH /api/v1/hubs/:id` call handled by Instance 1 clears only Instance 1's `hubs:all` key while Instances 2 and 3 keep serving stale hub data until their 60-second TTL expires. Likewise, in-process `EventEmitter` events remain trapped inside the emitting instance and cannot be distributed to separate notification workers or peer instances. To achieve stateless horizontal scaling, `node-cache` should be replaced with a centralized distributed cache such as **Redis**, and local `EventEmitter` should be replaced with a durable message broker such as **RabbitMQ** or **Apache Kafka** (or Redis Streams).

## 17. Testing & Screenshots

Run the automated backend integration tests:
```bash
cd backend
npm test
```

Screenshots directory (`screenshots/`):
- `01-my-parcels.png` — **COMPLETED** (captured from Google Chrome showing Moksita Pandit's parcels, status badges, `EXPRESS` tag, and status filter)
- `02-postman-booking-201.png` through `09-mongodb-saved-parcel.png` — **PENDING** (require manual desktop capture in Postman, Chrome DevTools UI, Terminal, and MongoDB Compass; detailed steps are provided in `24DCS064_SetA_Report.pdf`)
