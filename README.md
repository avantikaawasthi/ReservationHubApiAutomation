# Reservation Hub API Automation

## Test strategy

This suite uses Playwright with TypeScript and a Page Object Model. `pages/BookingApi.ts` keeps endpoint paths and reusable auth, CRUD, filter, and cleanup methods in one place. `tests/booking-api.spec.ts` focuses on observable API behavior, and `test-data/booking-data.ts` creates unique booking data.

Coverage prioritizes the booking lifecycle and incident risks: health and response contracts, create/read/PUT/PATCH/delete, token authentication, authorization failures, name/date filters, malformed IDs, invalid types and dates, negative/zero prices, and incomplete payloads. Assertions check response bodies and persisted state where useful, not only status codes.

The run uses one worker and no retries because Restful-booker is a shared instance that resets periodically. State-changing tests create a booking with a unique surname and future dates, then attempt cleanup. Tests do not rely on seeded records or execution order. Cleanup is best effort because a reset can occur during teardown. Retries are disabled so a real API failure is not hidden as a pass.

## Observed run

The Playwright report supplied for this assignment showed **17 passed, 10 failed, 0 skipped**. The failures are preserved as findings: date filtering omitted an existing booking; invalid prices, malformed values, and reversed date ranges were accepted with HTTP 200; empty/incomplete create requests returned HTTP 500; and an empty PATCH returned HTTP 200. See `BUGS.md` for reproduction details. Because the shared service can reset and change, this is a point-in-time result; rerun the suite before submission if the report is refreshed.

## Deliberate limits

This is API-only coverage. It does not test browser workflows, load or concurrency, exhaustive JSON Schema rules, or long-term persistence. It tests cookie-token authentication and missing/invalid auth; it does not duplicate every protected operation under every supported auth mechanism. Date tests use fixed future dates to avoid expiry during the assignment run.

## Run in VS Code

Open this folder in VS Code, then run:

```powershell
npm install
npm test
npm run test:report
```

The HTML report is generated at `playwright-report/index.html`. The assignment defaults are used unless `BOOKER_BASE_URL`, `BOOKER_USERNAME`, or `BOOKER_PASSWORD` are set. Do not commit real credentials. The project `.gitignore` excludes dependencies and transient test results but keeps the HTML report available for submission.

## Project layout

```text
pages/BookingApi.ts       Reusable API Page Object
test-data/booking-data.ts
 tests/booking-api.spec.ts
 utils/config.ts          Base URL and credentials
 playwright.config.ts
 BUGS.md
 playwright-report/       Generated HTML report
```

