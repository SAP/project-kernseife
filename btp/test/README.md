# Running the BTP tests

From the `btp` directory, run `npm ci`, followed by `npm test`. Tests regenerate
the CDS model modules before running, so a fresh checkout has the required
runtime enums and type declarations. The tests run with Vitest, which only
collects `test/**/*.test.ts`. For watch mode during development, run
`npx vitest`.

Run `npm run test:typecheck` to check the test and imported service code with
TypeScript. This command also generates the CDS model modules first.
