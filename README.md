# Reservation Hub API Automation

Runnable Playwright + TypeScript API test project using a Page Object Model.

## Open and run in VS Code

1. Open the `ReservationHubApiAutomation` folder in VS Code.
2. Open **Terminal → New Terminal** and run `npm install` once.
3. Run `npm test` to execute the complete suite.
4. Run `npm run test:report` to open the HTML report.

You can also use **Terminal → Run Task → Run API automation** after installing dependencies. `npm run typecheck` checks TypeScript without sending API requests.

## Folder layout

```text
ReservationHubApiAutomation/
├── .vscode/tasks.json       VS Code run tasks
├── pages/BookingApi.ts      Reusable API Page Object
├── test-data/booking-data.ts
├── tests/booking-api.spec.ts
├── utils/config.ts          Base URL and credentials
├── .env.example             Assignment defaults reference
├── package.json
├── playwright.config.ts
└── tsconfig.json
```

The test suite covers health and response contracts, auth, CRUD, filters, missing/invalid auth, malformed IDs, missing fields, wrong types, non-positive prices, and invalid date ranges. Each created booking gets a unique surname. The run is serial because the public sandbox resets and is shared. Teardown is best effort so resets do not hide test results.

Defaults are the assignment's Restful-booker URL and demo credentials. Override them with `BOOKER_BASE_URL`, `BOOKER_USERNAME`, and `BOOKER_PASSWORD` environment variables if needed. Do not commit real credentials.

The HTML report is generated at `playwright-report/index.html`. Candidate bugs in `BUGS.md` must be confirmed with the exact response from your run before submission. This project has not been run against the service in this environment.
