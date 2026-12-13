# FixForward Production Deployment Runbook

This runbook prepares the existing application for Render, Vercel, MongoDB Atlas, Cloudinary and configurable reverse geocoding. It does not deploy or modify live services.

## Architecture

- Frontend: Vercel
- Backend: Render web service
- Database: MongoDB Atlas
- Image storage: Cloudinary
- Reverse geocoding: backend-configurable; default public OpenStreetMap Nominatim

## Render backend settings

| Setting | Value |
| --- | --- |
| Service type | Web Service |
| Root Directory | repository root |
| Runtime | Node |
| Build Command | `npm ci && npm run build --workspace client` |
| Start Command | `npm run start --workspace server` |
| Health Check Path | `/api/health` |
| Instance binding | `0.0.0.0` via the application |
| Port | Render supplies `PORT`; the application uses `process.env.PORT` |

The backend workspace is `server`, but the repository root must remain the Render root directory because the npm workspace monorepo is installed from the root.

Render should use Node 22.x. The repository should also be configured with a Node engine range of 22 or newer before deployment. Do not deploy with a lower major version.

## Vercel frontend settings

The existing `vercel.json` is compatible with the monorepo:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Root Directory | repository root |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `client/dist` |
| SPA rewrites | `/(.*) -> /index.html` |

Set `VITE_API_URL` to the exact HTTPS Render API base, including `/api`.

## Environment inventory

### Render variables

| Variable | Required | Secret/public | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | Public | Set to `production`. |
| `PORT` | Render-managed | Public | HTTP listen port. |
| `CLIENT_URL` | Yes | Public | Exact HTTPS frontend origin(s), comma-separated if multiple. |
| `MONGODB_URI` | Yes | Secret | Atlas connection string. |
| `JWT_SECRET` | Yes | Secret | JWT signing secret, at least 32 characters. |
| `JWT_EXPIRES_IN` | Optional | Public | Token lifetime, default `7d`. |
| `COOKIE_SAME_SITE` | Optional | Public | `lax`, `strict`, or `none`. Production defaults to `none`; development defaults to `lax`. |
| `CLOUDINARY_CLOUD_NAME` | Production yes | Secret | Cloudinary account name. |
| `CLOUDINARY_API_KEY` | Production yes | Secret | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Production yes | Secret | Cloudinary API secret. |
| `GEOCODING_PROVIDER_URL` | Optional | Public | Compatible reverse-geocoding endpoint. |
| `GEOCODING_API_KEY` | Optional | Secret | Server-only provider key. |
| `GEOCODING_API_KEY_PARAM` | Optional | Public | Provider query parameter name, default `key`. |
| `GEOCODING_ATTRIBUTION_LABEL` | Optional | Public | Visible provider attribution label. |
| `GEOCODING_ATTRIBUTION_URL` | Optional | Public | Visible provider attribution link. |
| `GEOCODING_CONTACT_EMAIL` | Optional | Secret/public | Optional provider contact identity; do not invent one. |

### Vercel variables

| Variable | Required | Secret/public | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | Public | Exact HTTPS Render API URL ending in `/api`. |

No frontend variable should contain a database password, JWT secret, Cloudinary secret or geocoding API key.

## MongoDB Atlas

- Create a dedicated application database user with least-privilege access to the FixForward database.
- Use a TLS-enabled `mongodb+srv://` connection string.
- Restrict Atlas Network Access to Render's selected network strategy. A public allowlist is not a substitute for least privilege.
- Enable Atlas backups and verify restore procedures.
- Confirm the database supports MongoDB transactions because the existing repair workflow uses transactions.
- Run `npm run verify:atlas --workspace server` only from a secure deployment shell with `MONGODB_URI` already configured.

## Cloudinary

- Configure all three Cloudinary variables on Render.
- Keep API secrets server-side.
- Uploads are authenticated and server-mediated.
- Provider logos use `fixforward/provider-profiles`; repair images use `fixforward/repair-requests`.
- A real upload should be tested only after deployment and only with explicit approval.
- Asset cleanup remains an operational concern for failed or abandoned uploads; review Cloudinary retention and cleanup policies.

## Reverse geocoding

- Public Nominatim is the default provider.
- The backend sends a custom `FixForward/1.0` User-Agent.
- No contact email is invented. Configure `GEOCODING_CONTACT_EMAIL` only when a real, approved contact is available.
- MongoDB provides shared one-request-per-second reservation and successful-result caching.
- All application instances must share the same MongoDB database for the global limit guarantee.
- Public Nominatim remains subject to its usage policy and availability; manual address entry is preserved.
- Switching providers requires only backend environment configuration and no frontend change.

## Cookie authentication and CSRF

- Production uses a `__Host-fixforward-session` HttpOnly, Secure cookie with `Path=/` and no Domain attribute.
- Production defaults to `SameSite=None` because the Vercel frontend and Render backend are cross-origin.
- Development uses a non-Secure `fixforward-session` cookie with `SameSite=Lax`.
- The authentication JWT is never returned to frontend JavaScript and is not stored in local storage.
- Frontend Axios requests use `withCredentials`.
- A dedicated authenticated `/api/auth/csrf` endpoint issues a server-bound CSRF token.
- State-changing authenticated requests require `X-CSRF-Token`.
- Origin validation rejects untrusted origins when Origin or Referer is present.
- Logout revokes the MongoDB-backed session and clears the authentication cookie.
- MongoDB-backed sessions persist across backend restarts and multiple Render instances using the same database.
- Session expiry is checked by authentication middleware in addition to MongoDB TTL cleanup.

Cross-origin production cookies require both HTTPS and `SameSite=None`. If the frontend and backend are placed on a shared registrable domain, `SameSite=Lax` may be considered after browser-level testing.

## Deployment sequence

1. Confirm the repository is clean of unintended changes and `.env` files are ignored.
2. Configure Atlas, database user, network access and backup policy.
3. Configure Render environment variables without printing them.
4. Create the Render web service using the settings above.
5. Confirm `/api/health` returns connected database status.
6. Configure Vercel `VITE_API_URL`.
7. Build and deploy the frontend.
8. Confirm the frontend origin is included in Render `CLIENT_URL`.
9. Test login, registration, customer repair flow, provider quotation flow, provider profile, privacy pages and image upload.
10. Review Render logs and security events.
11. Confirm DNS, HTTPS and browser geolocation behavior.
12. Confirm cookie issuance, credentialed CORS, CSRF bootstrap, logout and session revocation in a browser.

## Rollback

- Roll back the frontend through Vercel deployment selection.
- Roll back the backend through Render deployment selection.
- Do not delete database collections or live records during rollback.
- Restore a database snapshot only through the approved Atlas restore process.

## Manual owner decisions

- Confirm a real support/privacy contact detail.
- Approve privacy and terms wording.
- Approve data-retention periods.
- Decide whether to move from local-storage JWTs to secure HttpOnly cookies with CSRF protection.
- Decide whether to add server-side token revocation.
- Confirm Atlas network-access and backup policy.
