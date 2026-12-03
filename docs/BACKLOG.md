# Backlog

Last reviewed against the code on 2026-12-03.

## Next (roadmap, in order)
- [x] Front end foundation: Vite + React + TypeScript, Redux Toolkit, CSS Modules (replaces the planned Styled-Components), Vitest and Testing Library
- [x] Auth screens: login, sign-up, route guards, logout, theme toggle, pt-BR messages via `Accept-Language`
- [ ] Upload screen: CSV upload with status polling
- [ ] Dashboard: charts with Recharts and an accessible palette of its own
- [ ] Sample CSV generator for the demo and the README
- [ ] Sprint 4 polish: responsive layout, logo, footer (see "Front end" below)
- [ ] Final README: front-end instructions, screenshots or GIF, "How this was built" section, security note about tokens in `localStorage`
- [ ] Update the CV with the project (target: end of next week)

Scope of v1: login, upload and dashboard. Screens for clients and orders are
out of scope for now (the API already supports them).

## Quick wins before the CV
Small items a reviewer reading the repository would notice.
- [ ] Root README: the status line still says the front end is next; add `/auth/me/` to the API table, mention `Accept-Language` (pt-BR) and the front-end setup
- [ ] Translate the Portuguese comments in `Dockerfile` and `docker-compose.yml`; translate `backend/api_tests.http` and add the registration, `me` and dashboard requests
- [ ] Remove the dead `MAILERS` setting in `core/settings.py` (Django reads `EMAIL_BACKEND`); revisit with e-mail confirmation
- [ ] Tighten `Client.cnpj_cpf` max_length to 14 (documents are stored as digits only) + migration
- [ ] Backend test housekeeping: move the shared helpers (`api_for`, `make_client`, `make_order`, `at`) to `conftest.py` (today `api_for` is copied in 4 files, `make_order` in 2), move the `normalize_document` tests to import from `clients.documents`, and finish moving the old importer tests to the `import_rows` helper
- [ ] Front-end test housekeeping: make `authSlice.test.ts` and `store.test.ts` use the shared `src/test/http.ts` helpers

## After the CV: production
- [ ] Hosting decision and costs (web, Celery worker, Postgres, Redis, static front end); research current plans first
- [ ] Production image: multi-stage build or build ARG without dev tools
- [ ] Shared storage for uploads: web and worker currently share files through a Docker volume (`upload.file.path`), which breaks when they run on separate hosts. Also clean up old CSV files
- [ ] Static files: WhiteNoise + `collectstatic`. Also settles `/admin` (register the models, or remove the route; today `admin.py` is empty in every app) and the unstyled DRF browsable API (`/static/rest_framework/*` returns 404 in Docker). The alternative there is to restrict renderers to JSON outside development
- [ ] Throttling (rate limiting) and e-mail confirmation on registration
- [ ] HTTPS settings (HSTS, secure cookies) and a Content Security Policy
- [ ] Docker/CI: map the container user's UID to the host's, so tools can write cache files without `--no-cache` (CI currently runs ruff check --no-cache and pytest -p no:cacheprovider as a workaround)
- [ ] Pin indirect dev dependencies (e.g. pluggy) or use a lock file, so rebuilds are reproducible
- [ ] Adopt `ruff format` and add `ruff format --check` to CI
- [ ] Own API error messages: the email uniqueness message comes from DRF's `UniqueValidator` (generic, already translated). Friendlier custom messages need `gettext` in the image and a `pt_BR` locale file

## Backend: decisions and optional
- [ ] Define the rule for negative amounts (refunds): today the importer rejects them as "Invalid amount", and no test pins that behavior
- [ ] Optional: validate CPF/CNPJ check digits (today only the length is checked)

## Front end
### Sprint 4 visual polish
- [ ] Logo: original SVG mark next to the "Sales Flow B2B" heading (the `<h1>` text stays for accessibility and tests), reused as the favicon, using the theme tokens so it works in both themes
- [ ] Footer: a `<footer>` in the `App` layout with copyright and authorship, pinned to the bottom on short pages. Decide the author's name spelling, a fixed or computed year, and the rights wording
- [ ] General alert style: today it is only colored text (`field-error`). Consider a bordered box with a soft background, applied to login and sign-up together

### Accessibility
- [ ] `disabled` vs `aria-disabled` on submit buttons: a disabled focused button can drop keyboard focus. Evaluate `aria-disabled` plus a submit guard on both auth forms
- [ ] Contrast guard test: read the `index.css` tokens and assert the WCAG AA pairs, so a palette change cannot silently break contrast

### Other
- [ ] Theme flash: check on the production build with a throttled network (DevTools, Slow 4G) whether the dark theme shows before the saved light theme applies. If so, set `data-theme` with a tiny inline script in `index.html`
- [ ] Storage errors: `localStorage` can throw (blocked or full). Handle it in `theme.ts` and `tokenStorage.ts`
- [ ] Retry after a failed session check: on a network failure while restoring the session the user lands as anonymous. A "try again" action would be friendlier
- [ ] Redirect after login: remember the page the user wanted (`from` state) once there is more than one private page
- [ ] Font subsets: the build emits cyrillic, greek and vietnamese files the app never needs. Import only the latin subsets
- [ ] Upload history: the API has no list endpoint for past uploads, only the status by id

## Known limitations
- Amount parser accepts odd inputs such as `1..5` (validates characters, not separator positions)
- CSV line numbers in the error report assume one physical line per record
- Whole CSV is read into memory
- Client search on `cnpj_cpf` matches digits only: a punctuated query like `11.111.111/0001-91` finds nothing
- Search uses `LIKE '%term%'` (no index); fine for small volumes, slow at millions of rows
- The dashboard revenue figure includes all non-cancelled orders, encompassing both PENDING and PROCESSING statuses; a “completed-only” view may become an option in the future.

### Auth: move the refresh token to an HttpOnly cookie

**Current decision:** the front end stores the access and refresh tokens in
`localStorage` (isolated in one module, `auth/tokenStorage`). Any XSS can read
and exfiltrate them. Chosen to avoid reopening the backend and to keep hosting
open; the trade-off is documented on purpose.

**Target:** refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie; access
token kept in memory; silent refresh when the app starts.

**Needs:**
- Backend views that set and clear the cookie and refresh from it, with tests
- CORS with credentials (origins are already explicit) and CSRF care on
  refresh and logout
- Front and API on the same site (or behind a reverse proxy) - decide together
  with hosting
- A loading state in the private route guard while the silent refresh runs
  (the guard already has a `checking` status to build on)
- Review SimpleJWT lifetimes and refresh rotation: rotation is on, but the
  token blacklist app is not installed, so old refresh tokens stay valid until
  they expire
