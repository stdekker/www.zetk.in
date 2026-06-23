# Local Development Fixture API

This document explains the local-development changes on this branch compared
with the current remote default branch.

Baseline used for this comparison:

- Remote `main` does not exist in `origin`.
- `origin/HEAD` points to `origin/master`.
- Compared against `origin/master` commit `29796d5` (`Use most recent common that fixes missing import`).

## Intent

The original development flow assumes access to the hosted Zetkin development
services on `api.dev.zetkin.org`, `login.dev.zetkin.org`, and
`www.dev.zetkin.org`. This branch changes the default Docker development flow
so maintainers can run the Activist Portal locally without those external
services.

The external development API flow is still available, but now requires explicit
opt-in environment variables.

## Default Development Flow

`./bin/run_dev` now defaults to:

- App: `http://localhost:8080`
- Webpack dev server: `http://127.0.0.1:81/static/`
- API: same-origin local fixture API under `/api/v1`
- Login: local `/login` route
- Logout: local `/logout` route

The script now removes stale `www_zetk_in` containers before starting and maps
container port `80` to host port `8080`, avoiding the privileged host port `80`
default in `origin/master`.

To use the old hosted development API flow:

```bash
ZETKIN_USE_LOCAL_API=0 \
ZETKIN_DOMAIN=dev.zetkin.org \
ZETKIN_LOGIN_URL=http://login.dev.zetkin.org \
WEBPACK_HOST=www.dev.zetkin.org \
./bin/run_dev
```

## Docker and Build Changes

`env/app/Dockerfile` was modernized as part of the dev-flow work:

- Uses `LABEL maintainer` instead of the deprecated `MAINTAINER`.
- Adds `ZETKIN_USE_LOCAL_API` as a build/runtime environment argument.
- Installs Node by downloading `node-v11.15.0-linux-x64.tar.xz` directly instead
  of using the Nodesource setup script.
- Adds `ca-certificates`, `curl`, and `xz-utils`.
- Uses `ENV KEY=value` syntax and JSON `CMD`.

`webpack.config.js` now exposes these values to the browser bundle:

- `ZETKIN_APP_URL`
- `ZETKIN_USE_LOCAL_API`

The default webpack host changed from `www.dev.zetkin.org` to `127.0.0.1` so
the Webpack Dev Server client connects to a host browsers can usually reach.
If a maintainer opens the app through a different hostname, `WEBPACK_HOST`
should match that browser-reachable host.

Troubleshooting: if the browser console reports `[WDS] Disconnected!`, check
that the app's rendered `/static/main.js` redirect and the Webpack Dev Server
client both use a hostname that the browser can reach on port `81`. Start the
container with `WEBPACK_HOST=<browser-reachable-host> ./bin/run_dev` when using
anything other than the default `localhost:8080` page URL.

## Local Authentication

When `ZETKIN_USE_LOCAL_API=1`, `src/server/app.js` does not initialize
`express-zetkin-auth`. Instead, it uses local auth from
`src/server/localApiRouter.js`:

- `GET /login` sets a readable `apiAccessToken=local-dev-token` cookie and
  redirects to `redirPath` or `/dashboard`.
- `GET /logout` clears the cookie and redirects to `/`.
- Protected routes redirect anonymous users to `/login?redirPath=...`.

Protected routes still use the same validation call sites, but the handler is
selected based on `ZETKIN_USE_LOCAL_API`.

## Local Fixture API

The fixture API is implemented without new npm dependencies.

Main files:

- `src/utils/localApiData.js`: deterministic in-memory fixture data and request
  handling.
- `src/server/localApiRouter.js`: Express router mounted at `/api/v1`, plus
  local auth handlers.
- `src/utils/localZetkin.js`: small Zetkin-compatible client used by both SSR
  and the browser in local mode.

The local client supports the subset of the old `zetkin` package that this app
uses:

- `configure()`
- `setAccessToken()`
- `resource(...).meta(...).get/post/put/patch/del()`
- leading-slash resources such as `resource('/users/me')`
- filter arguments passed to `get()`
- the existing promise result shape: `{ data: { data: ... }, meta }`

For browser requests, `localZetkin` fetches same-origin `/api/v1/...` and wraps
the JSON response back into the legacy Zetkin promise shape expected by the
Redux reducers. For server-side rendering, the same client calls the in-memory
fixture service directly.

## Fixture Data

Fixture state is seeded at process start and resets when the Node process or
container restarts.

Seeded objects:

- One verified user: `Local Developer` (`local@example.com`).
- One followed organization: `Local Development Organization`, slug
  `local-org`.
- One recommended organization: `Recommended Fixture Organization`.
- One campaign: `Local Campaign`, ID `101`.
- Three future actions with dates generated relative to startup.
- One survey: `Local Volunteer Survey`, ID `201`.
- One group: `Local Organizers`, ID `301`, with two members.
- Empty call assignments.

Supported local API endpoints include:

- User profile and auth-adjacent writes:
  - `GET /users/me`
  - `PATCH /users/me`
  - `POST /users`
  - `POST /users/me/password`
  - `POST /users/:id/password`
  - `POST /password_reset_tokens`
- Membership, following, and recommendations:
  - `GET /users/me/memberships`
  - `GET /users/me/following`
  - `PUT /users/me/following/:orgId`
  - `DELETE /users/me/following/:orgId`
  - `DELETE /users/me/memberships/:orgId`
  - `GET /users/me/recommended_organizations`
- Dashboard activity:
  - `GET /users/me/actions`
  - `GET /users/me/action_responses`
  - `GET /users/me/call_assignments`
- Organizations, campaigns, and actions:
  - `GET /orgs/:idOrSlug`
  - `GET /orgs/:orgId/campaigns`
  - `GET /orgs/:orgId/campaigns/:campaignId`
  - `GET /orgs/:orgId/actions`
  - `GET /orgs/:orgId/campaigns/:campaignId/actions`
- Groups and surveys:
  - `GET /orgs/:orgId/groups/:groupId`
  - `GET /orgs/:orgId/groups/:groupId/members`
  - `GET /orgs/:orgId/surveys/:surveyId`
- Writes used by the UI:
  - `POST /orgs/:orgId/join_requests`
  - `PUT /orgs/:orgId/actions/:actionId/responses/:personId`
  - `DELETE /orgs/:orgId/actions/:actionId/responses/:personId`
  - `POST /orgs/:orgId/surveys/:surveyId/submissions`
- Avatar placeholders:
  - `GET /orgs/:id/avatar`
  - `GET /users/:id/avatar`

Protected fixture API requests return `401` without the local dev token.
Unknown resources return `404`.

## URL Handling

`src/utils/urls.js` centralizes URL creation for app, API, login, settings,
call, organize, and avatar links.

In local fixture mode:

- API image links use `/api/v1/...`.
- Login uses `/login?redirPath=...`.
- Settings uses `/settings`.
- Open Graph app URLs use same-origin paths.
- The Organize link is suppressed because this repository does not implement
  `/organize`; otherwise the header rendered a dead local link.
- Call links use local `/call...` paths if any call assignments exist.

In non-local mode:

- API links continue to use `//api.${ZETKIN_DOMAIN}/v1/...`.
- Call links continue to use `//call.${ZETKIN_DOMAIN}/...`.
- App/settings/login/organize links use `ZETKIN_APP_URL` or `//www.${ZETKIN_DOMAIN}`.

`src/components/header/UserMenu.jsx` was added as an app-local copy of the
shared user menu markup so the app can use local URL helpers without modifying
the `src/common` submodule.

## SSR and Store Compatibility

`src/server/app.js` now attaches a local `req.z` client before preloading when
local mode is enabled. Non-local mode still uses `express-zetkin-auth` and the
real `zetkin` package.

`src/server/main.js` skips global `Z.configure()` in local mode because the
server uses per-request local clients instead.

Two reducers were adjusted for slug routes:

- `src/store/actions.js` now stores `org_id` from
  `action.campaign.organization.id` when available.
- `src/store/campaigns.js` now stores `campaign.org_id` from the campaign
  payload's organization when available.

This prevents `/o/local-org/campaigns/101` from rendering a 404 or failing SSR
when the route uses an organization slug but action components need numeric
organization IDs.

## Development Docs

`README.md` now describes the local default flow, the external-dev opt-out
command, and the host/port defaults.

`AGENTS.md` was added as a repository guide for coding style, file layout, and
the Docker-based development workflow.

## Verification Performed

The Docker image was built with:

```bash
./bin/build_dev
```

The local dev stack was started with:

```bash
./bin/run_dev -d
```

Verified through the running container:

- Webpack compiles successfully.
- `/static/main.js` redirects to `http://127.0.0.1:81/static/main.js`.
- `/sockjs-node/info` returns `200`.
- `/dashboard` returns `200` and renders `Local Campaign`.
- `/settings` returns `200`.
- `/o/local-org` returns `200`.
- `/o/local-org/campaigns/101` returns `200`.
- `/o/local-org/surveys/201` returns `200`.
- `/o/local-org/groups/301` returns `200`.
- Dashboard HTML does not render a local `/organize` link.
- Local API writes were exercised for:
  - email/language update,
  - follow/unfollow,
  - action signup/undo,
  - survey submission,
  - registration,
  - password reset,
  - avatar redirects.

Static checks:

```bash
git diff --check
node --check src/utils/localApiData.js
node --check src/utils/localZetkin.js
node --check src/server/localApiRouter.js
node --check src/utils/urls.js
```

## Known Tradeoffs

- The fixture API is not a full Zetkin Platform implementation. It only covers
  endpoints needed by this app's current local development paths.
- Fixture state is in memory and intentionally resets on process restart.
- Avatar endpoints redirect to an existing static image instead of serving
  user-specific or organization-specific images.
- Public pages still attempt to preload `users/me`; anonymous local requests
  produce an internal `401` during preload, which is caught and does not block
  rendering.
- No new automated test suite was added because this repository's `npm test`
  command is currently a stub.
