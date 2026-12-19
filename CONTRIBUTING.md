# Contributing to TerraDex

Start with the [local preview](docs/setup.md#local-preview). Most interface work can be done without provider credentials. Use your own development services for live scans.

## Make a change

1. Fork the repository, clone the fork and create a branch from `main`.
2. Keep changes focused. Add a regression test when fixing a bug.
3. Open a pull request with a description, the checks you ran and screenshots for visible changes. Use test data in screenshots.

## Project layout

| Directory | Responsibility |
| --- | --- |
| [app](app) | Next.js pages, API route handlers, manifest and global styles |
| [components](components) | Scanner support, discovery diagrams, voice controls and shared UI |
| [lib](lib) | Access checks, MongoDB operations, AI requests, validation and media processing |
| [scripts](scripts) | Build preparation and service checks |
| [tests](tests) | Vitest integration tests and Playwright browser scenarios |

## Run checks

Use Node.js 24. After `npm ci`, run the following from the project root.

```sh
npm run verify
npm run test:e2e
```

`npm run verify` runs `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. The [GitHub workflow](.github/workflows/checks.yml) runs the same command on pushes and pull requests to `main` without service credentials.

Vitest starts a temporary MongoDB replica set and may download a MongoDB binary on first use. The browser suite starts a server on port 3121 with private service configuration disabled. It uses Chrome, simulated media devices and test fixtures. If Chrome is unavailable, install Chromium with `npx playwright install chromium` and set `PW_CHANNEL=chromium`.

To run the additional WebKit and Firefox checks after the first suite exits, use

```sh
npx playwright install webkit firefox
npm run test:compat
```

Both browser suites use the same port. Run them sequentially. If you installed browsers in a custom cache, set `PLAYWRIGHT_BROWSERS_PATH` to that same directory before running the tests.

For a real local voice synthesis check, set `TERRADEX_TEST_PIPER=1` and run `npm run test:e2e -- tests/narration.spec.ts --project=desktop`. This downloads an English speech model.

## Reporting issues

For [bug reports](https://github.com/Shikhar3x/Terradex/issues), include the browser, device class, reproduction steps, expected behavior and actual behavior. Omit secrets, photos, coordinates, private notes and account IDs.

For a security issue, use GitHub’s **Security → Report a vulnerability** option when available. If it is unavailable, ask the maintainer for a private reporting channel without publishing the vulnerability details.
