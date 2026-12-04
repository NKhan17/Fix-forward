# FixForward

**Repair More. Waste Less.**

FixForward is a repair-first community platform connecting people with local electronics repair providers. Customers create repair requests, verified providers submit quotations, and customers track repairs through collection.

## Requirements

- Node.js 20.19+ (Node.js 22+ recommended)
- npm 10+

## Getting started

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `client/.env.example` to `client/.env.local` and `server/.env.example` to `server/.env`.
3. Start the frontend and backend together:

   ```sh
   npm run dev
   ```

The Vite client runs at `http://localhost:5173`; the Express API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` for the backend health response. The backend requires a reachable MongoDB database and a configured JWT secret before it starts.

You can also run each app separately with `npm run dev:client` or `npm run dev:server`. Build the frontend with `npm run build`.

## Environment variables

See the frontend and backend `.env.example` files for the development configuration. Set `MONGODB_URI` to your MongoDB Atlas connection string and `JWT_SECRET` to a random secret with at least 32 characters. `PORT`, `CLIENT_URL`, and `JWT_EXPIRES_IN` have development defaults. To enable repair image uploads, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `server/.env`. These credentials are used by the backend only; do not add them to frontend environment files.

## Backend API

All endpoints other than registration, login, and health require `Authorization: Bearer <token>`.

### Authentication

- `POST /api/auth/register` — create a customer (default) or provider account. Provider registration also requires `businessName`, `serviceCategories` (`laptops`, `smartphones`), and `serviceAreas`. Public registration does not accept the `admin` role.
- `POST /api/auth/login` — return a JWT for valid credentials.
- `GET /api/auth/me` — return the authenticated user's profile.

### Provider verification and platform overview

- `GET /api/admin/overview` — admin-only counts of actual users, providers, pending providers, and repairs.
- `GET /api/admin/providers/pending` — admin-only list of providers awaiting review; owner password data is excluded.
- `PATCH /api/admin/providers/:providerId/verification` — admin-only decision using `{"decision":"approve"}` or `{"decision":"reject","reason":"..."}`. A decision is recorded with its reviewer and timestamp. Public admin registration is disabled.

### Repairs and quotations

- `POST /api/repairs` — customer creates a request. Accepts category, brand, model, issue category, description, up to five HTTPS image URLs, and city/region/country location.
- `GET /api/repairs` — list the authenticated customer's requests.
- `GET /api/repairs/open` — verified provider lists open requests matching their categories and service areas. Customer identifiers and postal codes are omitted.
- `GET /api/repairs/assigned` — provider lists accepted/in-progress jobs assigned to their business, with quotation details and status timeline.
- `GET /api/repairs/my-quotations` — provider lists their submitted quotations and associated repair request details.
- `GET /api/repairs/history` — customer gets their requests and chronological updates; provider gets completed jobs assigned to their business.
- `GET /api/repairs/:repairRequestId` — customer reads their request and update timeline.
- `PATCH /api/repairs/:repairRequestId` — customer edits a request only while its status is `REPORTED`.
- `POST /api/repairs/:repairRequestId/cancel` — customer cancels a `REPORTED` or `QUOTED` request; open quotations are closed.
- `GET /api/repairs/:repairRequestId/quotations` — owning customer compares quotations.
- `POST /api/repairs/:repairRequestId/quotations` — verified provider submits a quote with cost, completion days, diagnosis, proposed solution, and warranty days.
- `POST /api/repairs/:repairRequestId/quotations/:quotationId/accept` — owning customer accepts one quote. Competing quotes close.
- `PATCH /api/repairs/:repairRequestId/status` — selected provider advances a repair to `REPAIRING` or `READY` and may add a note.
- `POST /api/repairs/:repairRequestId/collection` — owning customer confirms collection from `READY`.
- `POST /api/uploads/images` — authenticated customer uploads one image using multipart field `image`; accepts JPEG, PNG, or WebP up to 5 MB and returns an HTTPS Cloudinary URL. Returns `503 CLOUDINARY_NOT_CONFIGURED` if server credentials are missing.

The normal lifecycle is `REPORTED → QUOTED → ACCEPTED → REPAIRING → READY → COLLECTED`. Cancellation is a separate terminal path available only before quote acceptance. MongoDB transactions protect status changes, quote acceptance, and their history records; use a MongoDB Atlas deployment that supports transactions.

The React client is available at `http://localhost:5173`. It provides a public landing page, customer and provider registration/login, role-protected dashboards, repair request and quotation flows, tracking, repair history, and admin provider verification. Data views use the API and show empty states when the database has no records.

Example repair request:

```sh
curl -X POST http://localhost:5000/api/repairs \
  -H "Authorization: Bearer <customer-token>" \
  -H "Content-Type: application/json" \
  -d '{"deviceCategory":"laptops","brand":"Lenovo","model":"ThinkPad X1","issueCategory":"battery","description":"Battery drains quickly while idle.","images":["https://images.example.com/device.jpg"],"location":{"city":"Springfield","region":"Northside","country":"US"}}'
```

Example provider quotation:

```sh
curl -X POST http://localhost:5000/api/repairs/<repair-id>/quotations \
  -H "Authorization: Bearer <provider-token>" \
  -H "Content-Type: application/json" \
  -d '{"estimatedCost":125,"estimatedCompletionDays":3,"diagnosis":"Battery capacity is degraded.","proposedSolution":"Replace the battery and test charging.","warrantyDays":90}'
```

Run all backend tests with `npm test --workspace server`. Tests use in-memory MongoDB; the workflow tests run against a single-node replica set to exercise transactions and do not require Atlas credentials.

Example customer registration:

```sh
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Taylor Repair","email":"taylor@example.com","password":"secure-password-123"}'
```

Example provider registration:

```sh
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Taylor Repair","email":"provider@example.com","password":"secure-password-123","role":"provider","businessName":"Northside Repairs","serviceCategories":["laptops","smartphones"],"serviceAreas":["Northside"]}'
```

Example login:

```sh
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"taylor@example.com","password":"secure-password-123"}'
```

Example authenticated profile request:

```sh
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

## Project layout

- `client/` — React, Vite, Tailwind CSS, routing, and browser-side API dependencies
- `server/` — Express API, MongoDB models, authentication, and authorization foundation

## Current scope

The application includes the Phase 1 project setup, Phase 2 authentication foundation, Phase 3 transactional repair workflow, and Phase 4 frontend/API integration, provider verification, and secure Cloudinary image uploads. Cloudinary uploads require the three server-side credentials listed above. External production deployment and reviews are not included in this phase.
