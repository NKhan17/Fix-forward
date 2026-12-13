# FixForward

**Repair More. Waste Less.**

FixForward is a repair-first community platform connecting people with local electronics repair providers. Customers create repair requests, verified providers submit quotations, and customers track repairs through collection.

## Requirements

- Node.js 22+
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

See the frontend and backend `.env.example` files for safe development placeholders. Server startup validates `NODE_ENV`, `PORT`, `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, Cloudinary configuration, and optional cookie/geocoding settings. Production requires HTTPS frontend origins, a JWT secret of at least 32 characters, and all three Cloudinary credentials. Cloudinary credentials and `MONGODB_URI` must remain server-side.

Authentication uses an HttpOnly cookie and a MongoDB-backed server session. The JWT is never returned to frontend JavaScript or stored in local storage. State-changing authenticated requests require a server-bound CSRF token from `GET /api/auth/csrf`. The client uses `withCredentials` and does not inject Authorization headers. Set `VITE_API_URL` to the Render API URL on Vercel. Serve both sites over HTTPS in production.

## Backend API

All endpoints except registration, login, health, and the public policy pages require an authenticated session cookie. State-changing authenticated requests also require `X-CSRF-Token`.

### Authentication

- `POST /api/auth/register` — create a customer (default) or provider account. Provider registration also requires `businessName`, `serviceCategories` (`laptops`, `smartphones`), and `serviceAreas`. Public registration does not accept the `admin` role.
- `POST /api/auth/login` — validate credentials and set the HttpOnly authentication cookie.
- `GET /api/auth/me` — return the authenticated user's profile.
- `GET /api/auth/csrf` — return a CSRF token bound to the active server session.
- `POST /api/auth/logout` — revoke the active session and clear the authentication cookie.

### Customer profile

- `GET /api/profile` — customer reads their own account details and private saved address.
- `PATCH /api/profile` — customer updates their name, email, and/or structured saved address. Role and verification fields are not editable through this endpoint.
- `POST /api/profile/reverse-geocode` — authenticated customer or provider sends coordinates from an explicit browser location request and receives editable address fields. The endpoint does not save coordinates or profile changes.

The current-location option uses the public OpenStreetMap Nominatim reverse-geocoding service through the backend (no API key or additional environment variable is required). The customer profile and vendor profile share the same browser geolocation/reverse-geocoding utility and authenticated endpoint. Coordinates are sent to Nominatim only after the customer or vendor clicks the location button; coordinates are rounded to five decimal places before sending, and are not stored. Successful address lookups are cached for 24 hours under a hashed coordinate key. The server uses a shared MongoDB rate-limit document so all application instances using the same database enforce one request per second. If instances are configured with separate databases, this guarantee cannot hold. Vendor detection remains a draft until the vendor confirms it. The profile pages credit OpenStreetMap contributors. Browser geolocation requires HTTPS or localhost.

The backend provider URL and optional server-only API key are configurable with `GEOCODING_PROVIDER_URL`, `GEOCODING_API_KEY`, and `GEOCODING_API_KEY_PARAM`. Attribution label and URL can be configured with `GEOCODING_ATTRIBUTION_LABEL` and `GEOCODING_ATTRIBUTION_URL`. These variables are optional and are not exposed to the frontend. The application identifies requests with a custom `FixForward/1.0` User-Agent. No contact email is configured or invented; if the selected provider requires one, set `GEOCODING_CONTACT_EMAIL` server-side.

### Provider profiles

- `GET /api/providers/profile` — authenticated provider reads their own business profile, verification status, and stored review summary.
- `PATCH /api/providers/profile` — authenticated provider updates permitted business fields. Verification status, ratings, review counts, and administrative fields cannot be changed through this endpoint.
- `POST /api/uploads/provider-logo` — authenticated provider uploads an optional JPEG, PNG, or WebP shop logo through the existing Cloudinary configuration.

Provider profiles contain business contact details, a structured shop address, repair categories, display service areas, explicit city-wide coverage, and explicit PIN-code coverage. Service areas are stored as display values plus normalized comparison values. Existing provider records with only display service areas remain compatible because matching safely normalizes them at runtime.

### Provider verification and platform overview

- `GET /api/admin/overview` — admin-only counts of actual users, providers, pending providers, and repairs.
- `GET /api/admin/providers/pending` — admin-only list of providers awaiting review; owner password data is excluded.
- `PATCH /api/admin/providers/:providerId/verification` — admin-only decision using `{"decision":"approve"}` or `{"decision":"reject","reason":"..."}`. A decision is recorded with its reviewer and timestamp. Public admin registration is disabled.

There are no default admin credentials and no public admin sign-up. Provision the initial administrator through a controlled database operation; never promote an account from an untrusted request.

### Repairs and quotations

- `POST /api/repairs` — customer creates a request. Accepts category, brand, model, issue category, description, up to five HTTPS image URLs, and a request-specific location. House/building, street/area, city, region, country, postal code, and optional landmark are stored with that repair.
- `GET /api/repairs` — list the authenticated customer's requests.
- `GET /api/repairs/open` — verified provider lists open requests matching their categories and normalized locality coverage. Customer identifiers, postal codes, and full street addresses are omitted.
- `GET /api/repairs/assigned` — provider lists accepted/in-progress jobs assigned to their business, with the repair address, quotation details, and status timeline.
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
- `POST /api/repairs/:repairRequestId/reviews` — owning customer submits one 1–5 star review after collection. Provider averages and review counts are aggregated from stored reviews.
- `POST /api/uploads/images` — authenticated customer uploads one image using multipart field `image`; accepts JPEG, PNG, or WebP up to 5 MB and returns an HTTPS Cloudinary URL. Returns `503 CLOUDINARY_NOT_CONFIGURED` if server credentials are missing.

The normal lifecycle is `REPORTED → QUOTED → ACCEPTED → REPAIRING → READY → COLLECTED`. Cancellation is a separate terminal path available only before quote acceptance. MongoDB transactions protect status changes, quote acceptance, and their history records; use a MongoDB Atlas deployment that supports transactions.

Open-request matching extracts comma-separated components from the repair request's structured `houseBuilding`, `streetArea`, `region`, and `landmark` fields. It normalizes case, repeated whitespace, punctuation, and an explicit maintainable alias map (`Anand Nagar` ↔ `Anandnagar`). Matching uses exact normalized equality only; city and PIN code are handled separately. A provider can opt into city-wide coverage for a specific city or register explicit PIN codes. Existing provider service-area display values are preserved and normalized lazily when needed.

The React client is available at `http://localhost:5173`. It provides a public landing page, customer and provider registration/login, role-protected dashboards, customer profile and saved-address management, repair request and quotation flows, provider ratings, tracking, repair history, and admin provider verification. Data views use the API and show empty states when the database has no records.

Example repair request:

```sh
curl -X POST http://localhost:5000/api/repairs \
  -b cookies.txt \
  -H "X-CSRF-Token: <csrf-token>" \
  -H "Content-Type: application/json" \
  -d '{"deviceCategory":"laptops","brand":"Lenovo","model":"ThinkPad X1","issueCategory":"battery","description":"Battery drains quickly while idle.","images":["https://images.example.com/device.jpg"],"location":{"city":"Springfield","region":"Northside","country":"US"}}'
```

Example provider quotation:

```sh
curl -X POST http://localhost:5000/api/repairs/<repair-id>/quotations \
  -b cookies.txt \
  -H "X-CSRF-Token: <csrf-token>" \
  -H "Content-Type: application/json" \
  -d '{"estimatedCost":125,"estimatedCompletionDays":3,"diagnosis":"Battery capacity is degraded.","proposedSolution":"Replace the battery and test charging.","warrantyDays":90}'
```

Run all backend tests with `npm test --workspace server`. Tests use in-memory MongoDB; the workflow tests run against a single-node replica set to exercise transactions and do not require Atlas credentials.

## Production deployment preparation

### MongoDB Atlas

1. Use an Atlas cluster that supports transactions and create a database user with only the required read/write access to the FixForward database.
2. Allow the Render service's outbound IP addresses in Atlas Network Access. Avoid opening Atlas to all IPs unless you have deliberately accepted that risk.
3. Configure `MONGODB_URI` as a Render secret/environment variable; do not put it in Vercel.
4. To run the isolated live connectivity/persistence check, provide `MONGODB_URI` through the process environment and run:

   ```sh
   npm run verify:atlas --workspace server
   ```

   This command does not load `.env` files. It inserts and reads one uniquely identified document in `fixforward_phase6_checks`, then deletes only that document and verifies its removal. If cleanup cannot be confirmed, it prints the exact record ID for manual cleanup.

### Render backend

Create a Node web service from the repository with the repository root as its root directory:

- Build command: `npm ci`
- Start command: `npm run start --workspace server`
- Health check path: `/api/health`

Set these Render environment variables:

- `NODE_ENV=production`
- `CLIENT_URL=https://<your-vercel-domain>` (origin only, no path or trailing slash)
- `MONGODB_URI` (Atlas connection string)
- `JWT_SECRET` (random value, at least 32 characters)
- `JWT_EXPIRES_IN=7d` (or another supported duration)
- `COOKIE_SAME_SITE=none` for cross-origin Vercel/Render production cookies
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Render supplies `PORT` at runtime; the server listens on it automatically. Set `NODE_VERSION` to `22` in Render if the service's runtime settings do not already select Node 22.

### Vercel frontend

Create a Vercel project from the same repository with the repository root as its root directory. Select Node 22 in the project settings. The checked-in `vercel.json` runs `npm ci`, builds the client workspace, publishes `client/dist`, and rewrites SPA routes to `index.html`.

Set this Vercel environment variable for Production (and Preview only if you intend preview builds to use a backend):

- `VITE_API_URL=https://<your-render-service>.onrender.com/api`

After Vercel assigns the production domain, set the exact HTTPS origin as Render's `CLIENT_URL`. If you change the frontend domain, update `CLIENT_URL` and redeploy the backend.

### Controlled live Cloudinary check

The Cloudinary verification command consumes `MONGODB_URI`, `JWT_SECRET`, and the three Cloudinary variables already present in its process; it does not read `.env` files or print credentials:

```sh
npm run verify:cloudinary --workspace server
```

It creates a uniquely named temporary customer, starts the existing authenticated upload endpoint locally, uploads a tiny PNG through that endpoint, retrieves the returned HTTPS URL, derives and checks the asset ID within `fixforward/repair-requests/`, then deletes only that exact asset and temporary customer. No repair request or existing account is modified. If cleanup is not confirmed, it reports the exact item ID for manual cleanup. Run it from a secure terminal or deployment shell where the required variables are already configured. Do not pass credentials as command-line arguments or paste them into chat.

No hosting services are created or deployed by this repository.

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
  -c cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"email":"taylor@example.com","password":"secure-password-123"}'
```

Example CSRF bootstrap and authenticated profile request:

```sh
curl http://localhost:5000/api/auth/csrf -b cookies.txt
curl http://localhost:5000/api/auth/me -b cookies.txt
```

## Project layout

- `client/` — React, Vite, Tailwind CSS, routing, and browser-side API dependencies
- `server/` — Express API, MongoDB models, authentication, and authorization foundation

## Current scope

The application includes authentication, profiles, repair workflows, reviews, locality matching, location detection, the blue visual theme, and production deployment preparation for Vercel, Render, MongoDB Atlas, and Cloudinary. Live Atlas and Cloudinary checks are opt-in commands and must be run only in an environment where the corresponding production credentials are securely available. The project is not deployed by these instructions.
