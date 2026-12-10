 Getting Started

Welcome to `Kernseife`.

It contains these folders and files, following our recommended project layout:

| File or Folder | Purpose                              |
| -------------- | ------------------------------------ |
| `app/`         | content for UI frontends goes here   |
| `db/`          | your domain models and data go here  |
| `srv/`         | your service models and code go here |
| `package.json` | project metadata and configuration   |
| `readme.md`    | this getting started guide           |

## Local development setup

### 1. VSCode setup

Download and install [VSCode](https://code.visualstudio.com)

Following VSCode extensions are recommended to be installed:

- [SAP CDS Language Support](https://marketplace.visualstudio.com/items?itemName=SAPSE.vscode-cds)
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client)
- [SQLite Viewer](https://marketplace.visualstudio.com/items?itemName=qwtel.sqlite-viewer)
- [Rainbow CSV](https://marketplace.visualstudio.com/items?itemName=mechatroner.rainbow-csv)
- [Swagger Viewer](https://marketplace.visualstudio.com/items?itemName=Arjun.swagger-viewer)

### 2. Node Version Manager

Make sure you have installed `nvm` (for installation guide see [here](https://github.com/nvm-sh/nvm#installing-and-updating))
If you run the project for the first time run `nvm install` to install the required Node version otherwise you can run `nvm use` to use the appropriate installed version.

### 3. Install project dependencies

```sh
npm ci
npm ci --prefix db
```

## Dependency security maintenance

Use Node.js 24.18.0 (`nvm use`) for local development, matching the deployment workflow. Install
dependencies with `npm ci` in this directory; the HANA deployer has its own
lockfile in `db/`. Audit both with `npm audit` and `npm audit --prefix db`.

The root package overrides Lodash to a patched 4.x release and the UI5 Project
Pacote dependency to 22.0.1 with Sigstore 5.0.0. These address vulnerabilities
in the versions pinned by upstream build tooling. Keep the overrides until
upstream versions include those fixes, and validate all UI5 builds when changing
them. The unused UI5 JSDoc lint plugin was removed because it installed legacy
ESLint and vulnerable dependencies; linting uses the root `eslint.config.mjs`.

As of 28 November 2026, the production dependency audit
(`npm audit --omit=dev`) and the HANA deployer audit are clean. `node-forge`,
pulled in by the Cloud SDK `jks-js` dependency, is locked to the patched 1.4.4
release, and CAP development toolkit 10.2.1 bundles the patched body-parser
2.4.0.

The full audit still reports moderate advisories for `glob`
([GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)) and
`minimatch`
([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)).
They are development-only: typescript-eslint, the UI5 tooling and
`replace-in-file` pin affected major versions, and the only fixes npm offers
are downgrades of `replace-in-file` and `ui5-task-zipper`. Neither package is
part of the deployed server. Recheck when those tools publish releases that
use patched versions.

Packages that run install scripts are approved in the `allowScripts` section
of `package.json`. The `mbt` and `esbuild` approvals are pinned to a version,
so re-approve them with `npm install-scripts approve <package>` when a
dependency update changes that version.

## Dependency upgrade compatibility (26 October 2026)

All direct npm dependencies in the root, nine UI5 workspaces, and HANA deployer
are pinned to their latest stable releases checked on this date, except
TypeScript. TypeScript 6.0.3 is the latest supported by both ts-jest 29.4.15
(`typescript <7`) and typescript-eslint 8.72.0 (`typescript <6.1`); their peer
requirements prevent adopting TypeScript 7.0.2 yet. Transitive packages follow
the versions supported by their parent packages.

The update moves CAP to 10.2.1, HANA/SQLite adapters to 3.1.2, Express to 5.3.0,
Jest to 30.5.2, ESLint to 10.13.0, and UI5 runtime to 1.153.0. The CAP toolkit
is a local, pinned dependency, and deployment installs the lockfile with
`npm ci`. GitHub Actions and the Cloud Foundry CLI are updated as well.
Type generation and CAP type definitions are development dependencies, keeping
their optional toolkit peer out of the production server. Supported transitive
releases are refreshed and deduplicated, so CAP also uses Express 5.3.0.

CAP 10 requires Node 22 or newer. Its compiler maps the existing `Int64` usage
counter to HANA `BIGINT`; the checked-in migration widens the existing `INTEGER`
column. Validate this migration on the deployed HANA database. CAP 10 also
serializes Decimal/Int64 database values as strings by default; check usage
counts, percentage displays, and import/export flows during application testing.

The deployment TypeScript configuration sets `rootDir` explicitly so compiled
handlers stay under `gen/srv/srv`, and removes the deprecated `baseUrl` option.
ESLint 10 findings are fixed by removing unused initial assignments and retaining
the cause of wrapped ZIP errors. `test/cds-runtime.d.ts` declares the
deployment/disconnect APIs omitted by cds-types 0.20.0 for the test fixtures.

Validation: clean Node 24 installs of both lockfiles; dependency tree without
peer conflicts; application and test TypeScript checks; lint with zero errors;
the complete MTA build, including all nine UI5 ZIPs and production installs;
and a local smoke check of compiled server startup, all four OData metadata
endpoints and collection reads, security/cache headers, and custom favicon handling. The smoke check
uses SQLite and public release-state data, not deployed HANA/BTP connections.

At the time of the upgrade Jest passed 28 of 30 tests. The two failures also
occurred with the unchanged dependency versions: they incorrectly required CSV
`runId`, which is optional. They were corrected in
[PR #122](https://github.com/SAP/project-kernseife/pull/122). The HANA deployer
audit is clean; the application audit has the two upstream advisories described
above, reported through six affected packages (four in the production server).

## TypeScript 7 and Vitest (30 November 2026)

TypeScript 7.0 has no JavaScript compiler API, so tools that call that API do
not run with it. The project therefore installs two TypeScript versions side by
side, as the TypeScript 7.0 announcement recommends:

| Package name | Installs | Used by |
| --- | --- | --- |
| `@typescript/native` | TypeScript 7.0.2 | `tsc`: both type-checks and the production build |
| `typescript` | `@typescript/typescript6` 6.0.2 | typescript-eslint, through the compiler API; also provides `tsc6` |

Remove the alias, and its Dependabot ignore entry, once typescript-eslint
supports TypeScript 7; `typescript` then becomes the plain TypeScript 7 package
again.

Tests run with Vitest instead of Jest and ts-jest, and `npm run dev` and
`npm run hybrid` use `cds-tsx` instead of the ts-node based `cds-ts`. Neither
depends on the TypeScript package. Because `tsx` applies the `paths` of
`tsconfig.json` at run time, the `#cds-models` mapping to the generated
declaration files is set only in the type-check configurations
(`tsconfig.test.json` and `tsconfig.deployment.json`); at run time the import
resolves through the `imports` entry in `package.json`.

## Project checks

The `Project checks` GitHub workflow runs for pull requests and pushes to main. It installs dependencies from the lockfile, generates models through the test scripts, runs the Vitest suite, type-checks tests and application code, and lints without applying fixes. It builds the production bundle, verifies that all four custom CAP handlers are discovered and initialized, then builds the UI5 workspaces.

The workflow reads Node from `.nvmrc`, pins npm to the validated version 12.0.2, and builds with the CAP toolkit installed from the lockfile. The bundled-handler check installs the generated server's production dependencies and uses that bundle's CAP service factory for regression coverage of #96/#99; it does not require a database, destination credentials or a Cloud Foundry deployment.

To run that check locally after a production build:

```sh
node scripts/checkServiceHandlers.cjs
```
