# Repository Guidelines

## Project Structure & Module Organization
`src/` holds the application code. Use `src/components/` for page and UI components, `src/common/` for shared form and misc widgets, `src/store/` and `src/actions/` for Redux state, `src/server/` for Express-side rendering and form handling, and `src/client/main.js` as the browser entrypoint. Global SCSS lives in `src/scss/`; component-level styles sit next to their JSX files. Static assets belong in `static/`, and translated copy lives in `locale/`. Build output goes to `build/` and should not be hand-edited.

## Build, Test, and Development Commands
Use the Docker workflow described in `README.md`.

- `git clone --recursive …` pulls the repo together with the `src/common` submodule.
- `./bin/build_dev` builds the development container image.
- `./bin/run_dev` starts the app on `http://localhost:8080` and webpack assets on `http://127.0.0.1:81/static/`.
- `WEBPACK_HOST=www.dev.zetkin.org ./bin/run_dev` matches the legacy dev-domain flow.
- `./node_modules/.bin/gulp` performs a one-off transpile/copy build into `build/`.
- `./node_modules/.bin/gulp watch` rebuilds JS, SCSS, locale files, and static assets on change.

## Coding Style & Naming Conventions
Follow the existing JavaScript and JSX style: 4-space indentation, semicolons, and single quotes. Keep React components in PascalCase files such as `CampaignPage.jsx`; pair styles with matching `.scss` names such as `CampaignPage.scss`. Prefer relative imports within a feature area and keep Redux selectors/actions grouped by domain (`campaigns`, `orgs`, `surveys`). Match the current legacy React patterns already used here instead of mixing in newer framework idioms.

## Testing Guidelines
`npm test` is currently a stub and exits with an error, so rely on focused manual verification. After changes, run the Docker dev stack or `gulp`, then check the affected route in the browser, confirm server-side rendering still boots, and verify any touched locale strings or static assets are copied into `build/`. For SCSS changes, reload the page manually because styles are not hot-reloaded.

## Commit & Pull Request Guidelines
Recent history uses short, imperative commit subjects such as `Fix build issue in dev mode` and `Replace Gen2 Organize link with Gen3 organize link`. Keep commits narrowly scoped and describe the user-visible change first. Pull requests should include a concise summary, note any environment variables or host-file setup needed for review, link the relevant issue, and add screenshots for UI or styling changes.
