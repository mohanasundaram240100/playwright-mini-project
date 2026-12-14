# Copilot Instructions

## Project shape

This is a Playwright Test workspace using TypeScript and the CommonJS package setup.
The test runner is configured by `playwright.config.ts`; tests belong under `tests/` and end
in `.spec.ts`.

- `tests/` contains Playwright scenarios. The current suite is the Amazon login smoke scenario
  in `TC001_AmazonLoginFunctionality.spec.ts`.
- `pages/` is reserved for page-object modules. `loginPage.ts` and `homePage.ts` are currently
  empty, so new Amazon flow code may introduce the POM implementation rather than extend an
  existing abstraction.
- `playwright.config.ts` is the source of truth for test discovery and browser configuration.
- `package.json` has no `scripts` entries; invoke Playwright directly through `npx`.
- `.github/workflows/playwright.yml` mirrors the CI setup and runs the test suite on pushes and
  pull requests to `main` or `master`.

## Commands

Install dependencies and browsers:

```bash
npm ci
npx playwright install --with-deps
```

Run the complete suite:

```bash
npx playwright test
```

Run one spec file:

```bash
npx playwright test tests/TC001_AmazonLoginFunctionality.spec.ts
```

Run one test by title:

```bash
npx playwright test -g "Login with valid credentials"
```

Limit a run to one configured browser:

```bash
npx playwright test --project=chromium
```

Other useful variants combine those arguments, for example:

```bash
npx playwright test tests/TC001_AmazonLoginFunctionality.spec.ts --project=chromium
```

Open the generated HTML report after a run:

```bash
npx playwright show-report
```

There is no package-script build step, separate lint command, or configured local web server.
Do not infer a `npm run test`, `npm run lint`, or `npm run build` command.

## Configuration and behavior

- Test discovery is limited to `./tests` and `**/*.spec.ts`.
- All tests run in parallel by default. CI changes this to one worker and enables two retries.
- `forbidOnly` is enabled whenever `CI` is set.
- Configured projects are Chromium, Firefox, and WebKit using the Playwright desktop device
  profiles.
- Traces are recorded on the first retry.
- The HTML report is written to `playwright-report/`.
- A base URL and web server are not configured. Tests must use explicit URLs or introduce and
  wire them consistently through the Playwright configuration.
- Generated `test-results/`, `playwright-report/`, `blob-report/`, and browser auth/cache
  directories are ignored by Git.

## Repository-specific conventions

- Keep Playwright specs in `tests/` and use TypeScript imports from `@playwright/test`.
- Existing test suites use an identifier and behavior-oriented describe/title structure, for
  example `TC001_AmazonLoginFunctionality.spec.ts` and
  `"Amazon Login Functionality"` / `"Login with valid credentials"`.
- Use `pages/*.ts` for reusable page-object classes or helpers once the empty POM files gain
  implementation. Keep browser-facing selectors and interactions out of specs only if a POM is
  introduced; the suite currently uses direct Playwright APIs.
- This repository is a macOS working copy and contains some Apple resource-fork metadata named
  `._*`. Those files are ignored by Git, but they can confuse local test discovery and should
  not be treated as source, edited, or used as test files.
