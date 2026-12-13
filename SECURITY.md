# FixForward Production Security and Privacy Readiness

This document records the current security baseline and remaining owner decisions. It is not a penetration-test certificate or legal-compliance certification.

## Implemented controls

### Authentication

- bcrypt password hashing with 12 rounds.
- JWT signing uses HS256 with a configured secret.
- JWT verification restricts accepted algorithms to HS256.
- Invalid, malformed and expired tokens are rejected.
- Public registration rejects admin roles.
- Duplicate registration errors are generic to reduce account enumeration.
- Login and registration are shared-MongoDB rate limited.
- Failed login, invalid-token and authorization-denied events are logged without credentials or tokens.

### Authorization

- Protected routes use authentication and role authorization.
- Repair ownership checks are performed in database queries.
- Provider profile updates use the authenticated provider owner.
- Provider verification remains admin-only.
- Quotation, review, collection and repair-status flows preserve object-level ownership checks.
- Open repair listings omit full address fields for unrelated providers.

### API hardening

- Helmet security headers are enabled.
- CORS is allowlisted from `CLIENT_URL`; production supports a comma-separated origin allowlist.
- JSON request bodies are capped at 1 MB.
- Zod validation uses strict schemas for user-controlled fields.
- Request IDs are generated and returned in responses and error bodies.
- Unhandled errors are logged with request ID, method, path and error code only.
- Shared MongoDB rate limits protect sensitive operations.

### Uploads

- Uploads use server-side multipart validation.
- File size is capped at 5 MB.
- MIME type and file signature are validated.
- Provider logos are provider-authenticated.
- Cloudinary credentials remain server-side.

### Reverse geocoding

- Custom `FixForward/1.0` User-Agent.
- Shared MongoDB one-request-per-second reservation.
- 24-hour successful-result cache under a hashed coordinate key.
- Coordinates are rounded to five decimal places before sending.
- 403, 429 and 5xx handling with Retry-After/cooldown.
- Backend provider and attribution configurability.
- Visible attribution and manual address fallback.

### Privacy and data requests

- Public Privacy Policy and Terms pages are available.
- Registration presents privacy and terms notices and records acceptance version/timestamp when accepted.
- Authenticated customers/providers can submit access, correction or deletion requests.
- Deletion is request-based; automatic destructive deletion is not performed.

## Findings remaining unresolved

### High: JWT local-storage XSS exposure

- **Affected:** `client/src/services/api.js`, `client/src/context/AuthContext.jsx`
- **Impact:** A successful frontend XSS can read the bearer token from local storage.
- **Status:** Unresolved. The current flow is kept for compatibility. A complete secure HttpOnly-cookie + CSRF migration requires coordinated frontend/backend changes and is a separate deployment decision.

### High: No server-side session revocation

- **Affected:** JWT issuance and authentication middleware
- **Impact:** A stolen token remains valid until expiration; logout only removes browser state.
- **Status:** Unresolved. Add a server-side token version or session revocation model before requiring immediate compromise response.

### Medium: Password reset/recovery absent

- **Affected:** authentication flow
- **Impact:** No self-service recovery or secure reset workflow exists.
- **Status:** Unresolved; owner must decide whether to add a verified reset flow.

### Medium: Public Nominatim shared-limit guarantee

- **Affected:** `server/services/reverseGeocodeService.js`
- **Impact:** The limit is shared only across instances using the same MongoDB database.
- **Status:** Documented limitation. Separate databases cannot guarantee one request per second.

### Medium: Cloudinary orphan cleanup

- **Affected:** image upload flow
- **Impact:** Failed downstream operations can leave uploaded assets.
- **Status:** Unresolved; add cleanup/retention policy if upload abandonment is operationally significant.

### Low: Data-retention schedule not approved

- **Affected:** privacy policy and data request workflow
- **Impact:** Fixed retention periods cannot be claimed without owner/legal approval.
- **Status:** Owner/legal decision required.

## Route authorization audit

| Route group | Access control |
| --- | --- |
| `/api/auth/*` | Public register/login; `/me` authenticated |
| `/api/providers/profile` | Provider-only, authenticated owner |
| `/api/profile/*` | Customer-only profile; reverse geocode customer/provider |
| `/api/admin/*` | Admin-only |
| `/api/uploads/images` | Customer-only |
| `/api/uploads/provider-logo` | Provider-only |
| `/api/repairs/*` | Role-specific customer/provider routes with object ownership checks |
| `/api/repairs/:id/quotations/*` | Customer comparison/acceptance; provider quote creation |
| `/api/repairs/:id/reviews` | Customer-only, repair owner and collected-status checks |
| `/api/data-requests` | Authenticated customer/provider; request is associated to authenticated user |

## Injection assessment

- MongoDB is the only database technology in the application.
- Raw user objects are not passed to database filters.
- Zod schemas are strict for request bodies and params.
- Object IDs are validated with regex schemas.
- No user-controlled JavaScript execution or `$where` operations are present.
- No SQL query integration is present.
- React escapes user-controlled text; no `dangerouslySetInnerHTML` usage was found.

## Security testing

The automated suite covers missing/invalid/expired tokens, public admin registration rejection, role authorization, cross-account repair access, provider profile isolation, review ownership, malformed IDs, CORS, request IDs, Helmet headers, login rate limiting, upload authorization, address privacy, and mocked reverse-geocoding behavior.

## Log handling

Security logs contain event type, request ID, HTTP method, route path, role and reason. They do not contain passwords, bearer tokens, authorization headers, raw addresses or precise coordinates.

## Required owner/legal decisions

- Confirm privacy and terms wording.
- Confirm a real support/privacy contact.
- Approve data-retention periods.
- Decide JWT storage/revocation strategy.
- Approve Atlas network access and backup policy.
- Approve public Nominatim use and provider fallback.
