# Playwright TypeScript Automation Framework

A multi-layer test automation project for OpenCart and the FakeStore demo API. It uses Playwright Test with TypeScript, Page Objects for web tests, Playwright's `request` fixture for API tests, and MySQL queries for database verification.

## At a glance

- **Browser:** Chromium, headless by default.
- **Test runner:** `@playwright/test`.
- **Organization:** web, API, and DB specs under `tests/`.
- **Current configured suite:** 49 tests tagged `@master`:
  - 12 web tests, including the data-driven login rows and shopping E2E.
  - 36 FakeStore API tests.
  - 1 OpenCart UI/Admin/MySQL test.
- **Test data:** Faker-generated data and JSON/CSV/Excel readers.
- **Reports:** Playwright HTML, JUnit XML, a custom HTML report, and Allure result files.

Firefox and WebKit (Playwright's Safari engine) are commented out in the config because their browser runtimes could not launch on the current Windows host. Chromium is the active project.

## Project structure

```text
.
├── .claude/skills/playwright-cli/       # CLI usage instructions and references
├── .playwright-cli/                     # Local CLI snapshots and console logs
├── .dockerignore                        # Files excluded from the Docker build context
├── api/
│   ├── endpoints/routes.ts            # FakeStore endpoint paths
│   └── schemas/                        # Product, user, and cart JSON schemas
├── allure-report/                      # Placeholder for rendered Allure output
├── allure-results/                     # Raw Allure results
├── blob-report/                        # Placeholder for optional blob reports
├── custom-report/                      # Custom HTML report and attachments
├── docs/
│   └── Framework-Step-By-Step.pdf      # Framework reference document
├── Dockerfile                           # Playwright test-runner image definition
├── docker-compose.yml                   # Container config, env file, and output mounts
├── docker-entrypoint.sh                 # Maps suite names to npm test selectors
├── docker-execution-steps.txt            # Quick Docker Desktop execution checklist
├── fixtures/
│   └── pageFixtures.ts                 # Shared Playwright fixtures and page objects
├── pages/                              # OpenCart Page Object classes
├── prompts/                            # Scenario prompts used to build the test suites
├── playwright-report/                  # Placeholder for standard HTML output
├── reports/                            # HTML and JUnit outputs
├── testdata/                           # JSON, CSV, and Excel login datasets
├── test-results/                       # Playwright run artifacts
├── tests/
│   ├── api/fakestore-api.spec.ts       # FakeStore API coverage
│   ├── db/opencart-customer-e2e.spec.ts # UI + Admin + MySQL validation
│   └── web/                            # OpenCart browser scenarios
├── utils/                              # Data, DB, reporting, and cleanup utilities
├── .env.example                        # Safe environment-variable template
├── .gitignore                          # Excludes secrets, dependencies, and generated output
├── env_setup.bat                       # Legacy Windows dependency setup helper
├── package.json                        # Dependencies
├── package-lock.json                   # Reproducible npm dependency versions
├── playwright-mcp-context.md           # Framework conventions for test generation
├── playwright.config.ts                # Projects, reporters, retries, and test settings
└── tsconfig.json                       # TypeScript compiler settings
```

### Main files and folders

| Path | Purpose |
| --- | --- |
| `playwright.config.ts` | Configures test discovery, the Chromium project, headless mode, timeout, parallelism, retries, reporters, and global result cleanup. It selects tests with the `@master` tag. |
| `Dockerfile` | Builds a Node image from Microsoft's Playwright 1.66.1 Noble image, installs locked npm dependencies, and sets the test entrypoint. |
| `docker-compose.yml` | Defines the `playwright-tests` service, loads `.env`, mounts the project and report folders, and keeps container dependencies available. |
| `docker-entrypoint.sh` | Selects all or a tagged suite (`web`, `api`, `db`, etc.) and forwards additional Playwright CLI arguments. |
| `.dockerignore` | Keeps local dependencies, secrets, generated output, docs, and development-only files out of the image build context. |
| `fixtures/pageFixtures.ts` | Extends Playwright's `test` fixture with the OpenCart page objects. The home-page fixture opens `WEB_APP_URL`; teardown closes the page and context. |
| `pages/HomePage.ts` | Account navigation, product search, and cart navigation. |
| `pages/RegisterPage.ts` | Customer registration form and registration confirmation. |
| `pages/LoginPage.ts` | Customer login form and warning-message checks. |
| `pages/AccountPage.ts` | My Account and customer logout actions/assertions. |
| `pages/ProductPage.ts` | Search result, product details, price, and add-to-cart checks. |
| `pages/CartPage.ts` | Cart product, quantity, unit price, grand total, and error checks. |
| `pages/AdminPage.ts` | OpenCart Admin login, customer navigation, filtering, and result validation. |
| `tests/web/opencart-web-flows.spec.ts` | Registration, login/logout, product search/cart, and JSON-driven login scenarios. |
| `tests/web/end-to-end-shopping-flow.spec.ts` | Registers a customer, logs back in, adds a configured product, and validates the cart. |
| `tests/db/opencart-customer-e2e.spec.ts` | Registers through the UI, verifies the customer in Admin and MySQL, then removes the test customer in a `finally` block. |
| `tests/api/fakestore-api.spec.ts` | Authentication and CRUD/read scenarios for products, users, and carts; sorting, filtering, and schema checks. |
| `api/endpoints/routes.ts` | Central FakeStore base URL and route templates. |
| `api/schemas/` | JSON Schema definitions validated with Ajv for product, user, and cart responses. |
| `utils/dataGenerator.ts` | Faker-based customer and API payload generation. |
| `utils/DataProvider.ts` | Reads JSON, CSV, and Excel test data. The web login data-driven tests currently use JSON. |
| `utils/dbClient.ts` | Executes parameterized MySQL queries and closes each connection in `finally`. |
| `utils/helper.ts` | Small shared formatting and sample-data helpers. |
| `utils/CustomReporter.ts` | Generates timestamped custom HTML reports, an index/history page, and copies test attachments into custom report folders. |
| `utils/cleanTestResults.ts` | Runs as global setup; deletes generated files under the result directories while preserving directories and `.gitkeep` placeholders. |
| `testdata/` | Login test data in JSON, CSV, and Excel formats. |
| `prompts/` | OpenCart web, FakeStore API, DB, and utility prompt documents. |
| `playwright-mcp-context.md` | Project-wide architecture, naming, and test-generation conventions. |
| `.env.example` | Blank template of environment keys; copy it to `.env` and supply local/CI values. |
| `package.json` / `package-lock.json` | Project dependencies, tagged test scripts, and locked versions. |

## Setup on a new machine

Prerequisites: Node.js/npm, a reachable OpenCart instance, and—if running the DB test—a reachable MySQL database with the expected OpenCart schema. API tests require network access to FakeStore unless `API_BASE_URL` is redirected.

```powershell
npm ci
npx playwright install chromium
Copy-Item .env.example .env
```

Then fill in `.env` with environment-specific values. Keep `.env` private; it is ignored by Git. In CI, provide the same values through the CI secret/environment-variable store rather than committing `.env`.

`env_setup.bat` is a legacy Windows helper that installs dependencies individually and invokes a general Playwright browser install. For this Chromium-only configuration, `npm ci` followed by `npx playwright install chromium` is the recommended setup.

## Run tests with Docker

Docker is an alternative to installing Node.js dependencies and Playwright browsers directly on the host. Start Docker Desktop and wait until its engine is running before executing these commands. From the project root, create `.env` from `.env.example` and configure the values the selected tests need; Compose requires `.env` because it is listed as the service's `env_file`.

```powershell
# Build the Playwright test-runner image
docker compose build

# Confirm the image was created
docker images playwright-opencart

# Run a selected test group
docker compose run --rm playwright-tests web
```

Replace `web` with `api`, `db`, `e2e`, `datadriven`, `sanity`, `regression`, or `master` to run that tagged group. Omit the suite argument (or use `all`) to run the default configured suite. Extra Playwright arguments are forwarded, for example:

```powershell
docker compose run --rm playwright-tests web --workers 2
```

The `db` selector runs the UI/Admin/MySQL scenario and requires valid OpenCart Admin and MySQL settings in `.env`. The API group needs FakeStore network access; web and E2E groups need an accessible OpenCart instance. This Compose setup runs the test runner only—it does not start OpenCart or MySQL. From inside the container, `localhost` refers to the container; when the application or database runs on the Windows host, configure its address using `host.docker.internal` rather than `localhost`. Services running in another Compose project need a network/address reachable from this container.

The image uses Microsoft's `mcr.microsoft.com/playwright:v1.66.1-noble` base, installs dependencies via `npm ci`, and runs headless with `CI=true`. Compose binds the project and report/result directories so generated reports and artifacts remain on the host; an anonymous `/app/node_modules` volume preserves the container's installed dependencies. `.env` is excluded from the image build context and supplied to the container at runtime.

### Environment configuration

Use `.env.example` as the key list. Important settings:

| Variables | Used for |
| --- | --- |
| `WEB_APP_URL` | OpenCart storefront base URL; the Admin URL is derived from it. |
| `PRODUCT_NAME`, `PRODUCT_QUANTITY` | Product selection and quantity checks in web scenarios. |
| `TOTAL_PRICE` | Expected formatted product/cart total in the shopping E2E. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | Admin login in the UI + DB flow. |
| `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` | MySQL connection. `DB_PORT` is optional in the client; configure the credentials for the target database. |
| `API_BASE_URL` | Optional FakeStore base URL; defaults to the URL in `Routes`. |
| `PRODUCT_ID`, `USER_ID`, `CART_ID`, `LIMIT` | FakeStore request parameters. Supply valid numeric values; blank values in `.env` are not the same as omitted values. |
| `START_DATE`, `END_DATE` | Required date range for the cart API scenario; use the API's expected date format. |
| `TEST_ENV`, `TEST_AUTHOR` | Optional custom-report labels. |

The template also retains `APP_ENV`, `APP_EMAIL`, `APP_PASSWORD`, `USERNAME`, and `PASSWORD`; the current specs do not read these directly.

## Running tests

The config is headless and currently defines only the `chromium` project. The `@master` grep means normal runs include tests carrying that tag.

```powershell
# Entire configured suite
npx playwright test --project=chromium

# Run by layer
npx playwright test --project=chromium --grep "@web"
npx playwright test --project=chromium --grep "@api"
npx playwright test --project=chromium --grep "@db"

# Run a single spec
npx playwright test --project=chromium tests/web/opencart-web-flows.spec.ts
npx playwright test --project=chromium tests/api/fakestore-api.spec.ts
npx playwright test --project=chromium tests/db/opencart-customer-e2e.spec.ts

# Discover tests without running them
npx playwright test --project=chromium --list
```

Useful tags include `@master`, `@sanity`, `@regression`, `@web`, `@api`, `@db`, `@datadriven`, and `@end-to-end`.

## Test and fixture design

- **Web:** tests call page-object methods and assert user-visible outcomes. Locators and page actions stay in `pages/`; scenario flow stays in `tests/web/`.
- **Fixture lifecycle:** `pageFixtures.ts` provides page objects around Playwright's page fixture and closes each page/context after a test.
- **API:** API specs use Playwright's built-in `request` fixture, centralized `Routes`, generated payloads, status/body assertions, and Ajv schema validation.
- **Database:** the DB scenario checks the same generated customer across the storefront, Admin, and `oc_customer`; SQL values are parameterized. It deletes the temporary customer in `finally`, including on assertion failure.
- **Data isolation:** browser contexts are test-scoped and customer emails are generated uniquely. The DB test also cleans up its customer; API tests exercise the FakeStore demo API.
- **Tags:** `@master` is the configured selection filter; the other tags group tests for focused runs.

## Reports and generated artifacts

Before a run, global setup removes regular files recursively from `test-results/`, `reports/`, `custom-report/`, and `allure-results/`. It preserves directory structures and `.gitkeep` files to reduce accumulated report storage.

- `test-results/artifacts/` — Playwright test artifacts such as failure screenshots, retained videos, and retry traces.
- `reports/html-report/` — Playwright HTML report.
- `reports/junit-results.xml` — JUnit XML output for CI ingestion.
- `custom-report/` — timestamped custom HTML report, `index.html`/`history.html`, and copied screenshots/videos/traces.
- `allure-results/` — raw Allure result files and attachments.
- `allure-report/` — placeholder for an optional rendered Allure report.
- `playwright-report/` and `blob-report/` — placeholders for alternate Playwright reporter outputs.

Open the Playwright HTML report after a run with:

```powershell
npx playwright show-report reports/html-report
```

Screenshots are configured for failures, videos are retained on failure, and traces are collected on the first retry. Retries are enabled only when `CI` is set; CI runs use one worker.

Generated files, `.env`, and `node_modules/` are ignored by `.gitignore`. The report directories contain tracked `.gitkeep` placeholders; `package-lock.json` is used to install dependencies on other machines.

## Interview quick prep

### 30-second project summary

“This is a TypeScript Playwright framework with 49 Chromium tests across browser UI, REST API, and MySQL validation. The UI layer uses Page Objects and custom fixtures; API tests use Playwright's request context and Ajv schemas; the DB flow verifies a generated customer across the storefront, Admin, and MySQL. Test data is generated or loaded from files, and report artifacts are cleaned before each run.”

### Concepts to explain

1. **Why Page Objects?** Keep locators and reusable page actions in one place so tests focus on business flows and are easier to maintain.
2. **Why fixtures?** Inject shared page objects into tests and centralize setup/teardown without repeating browser navigation and construction.
3. **Why unique data?** Parallel tests can share a backend; generated customer emails reduce collisions and make independent tests repeatable.
4. **How is the DB flow reliable?** It uses parameterized SQL and a `finally` cleanup so the temporary customer is removed even when verification fails.
5. **How are APIs validated?** Check HTTP status and business data, then validate representative product/user/cart response shapes with JSON Schema and Ajv.
6. **How are failures debugged?** Inspect the Playwright HTML/custom report, test output, screenshots, video, and traces; run a focused spec or tag while iterating.
7. **How is CI behavior different?** `CI` enables retries and reduces workers to one; headless mode and browser project selection are configured centrally.

### Current implementation notes

- `tsconfig.json` has `strict: true`, but its `include` currently lists only `playwright.config.ts`; a standalone `tsc` run therefore does not type-check every test and page-object file.
- `package.json` currently has no `test` script.
- Firefox and WebKit are intentionally disabled until their runtime dependencies are available on the host.
