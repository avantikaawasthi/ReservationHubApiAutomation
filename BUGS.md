# Bug report working notes

The findings below were reproduced in the shared-sandbox Playwright run (17 passed, 10 failed). Booking IDs vary because the sandbox resets. Re-run before submission and attach the generated HTML report.

## Confirmed in run: date filters omit an exact matching booking

- **Severity:** Medium. Partners relying on date searches can miss a booking that exists and has matching dates.
- **Reproduction:** `npm test -- --grep "dates filters return matching booking"`
- **Setup:** The test creates a booking with check-in `2031-04-10` and checkout `2031-04-14`, then reads it back. The read-back assertion passed and confirmed those dates.
- **Request:** `GET /booking?checkin=2031-04-10&checkout=2031-04-14`
- **Expected:** The returned booking IDs include the newly created booking (ID `47` in the shared run shown).
- **Actual:** HTTP 200 with an empty ID array `[]`.
- **Evidence:** Playwright output showed `dates filter {"checkin":"2031-04-10","checkout":"2031-04-14"} should include booking 47; received IDs: []` after the direct-read precondition passed.

## High: negative and zero prices are accepted

- **Severity:** High. A negative total can corrupt booking totals and directly matches the incident scenario.
- **Reproduce:** `npx playwright test -g "creation rejects totalprice -1"`
- **Request:** `POST /booking` with a valid booking and `totalprice: -1` (the suite also tests `0`).
- **Expected:** HTTP 400 or 422; no booking created.
- **Actual:** HTTP 200 with a `bookingid` and the invalid booking returned. The run showed IDs 4155 (`-1`) and 4180 (`0`).
- **cURL:** `curl -i -X POST "https://restful-booker.herokuapp.com/booking" -H "Content-Type: application/json" -d "{\"firstname\":\"QA\",\"lastname\":\"NegativePrice\",\"totalprice\":-1,\"depositpaid\":true,\"bookingdates\":{\"checkin\":\"2031-04-10\",\"checkout\":\"2031-04-14\"},\"additionalneeds\":\"Breakfast\"}"`

## High: invalid date ranges are accepted on create and update

- **Severity:** High. Impossible stays can flow into partner and billing systems.
- **Reproduce:** `npx playwright test -g "checkout before check-in"`
- **Request:** `POST /booking` with `checkin=2031-04-15` and `checkout=2031-04-10`. The suite also reproduces this on authenticated PUT with check-in `2031-05-20` and checkout `2031-05-19`.
- **Expected:** HTTP 400 or 422; no invalid booking saved.
- **Actual:** HTTP 200. Create returned a booking ID (4133 in the run); PUT returned the booking with reversed dates.
- **cURL:** `curl -i -X POST "https://restful-booker.herokuapp.com/booking" -H "Content-Type: application/json" -d "{\"firstname\":\"Reversed\",\"lastname\":\"Dates\",\"totalprice\":50,\"depositpaid\":false,\"bookingdates\":{\"checkin\":\"2031-04-15\",\"checkout\":\"2031-04-10\"}}"`

## Medium: malformed values and dates are accepted

- **Severity:** Medium. Invalid records can fail later during search and partner processing.
- **Reproduce:** `npx playwright test -g "creation rejects wrong types"` and `npx playwright test -g "creation rejects malformed dates"`.
- **Request:** The suite submits a string price (`"cheap"`) and string boolean (`"yes"`), then submits non-date strings (`"not-a-date"`, `"also-bad"`).
- **Expected:** HTTP 400 or 422.
- **Actual:** HTTP 200 with a booking ID and booking object. The wrong-type response serialized the invalid price as `null`; malformed date input was also accepted.

## Medium: missing required fields produce HTTP 500

- **Severity:** Medium. Client input errors should receive a clear 4xx response; HTTP 500 incorrectly reports a server failure.
- **Reproduce:** `npx playwright test -g "creation rejects empty payload"` or `npx playwright test -g "creation rejects missing required fields"`.
- **Request:** `POST /booking` with `{}` or with only `{"firstname":"Only"}`.
- **Expected:** HTTP 400 or 422 with a useful validation message.
- **Actual:** HTTP 500, body `Internal Server Error`.
- **cURL:** `curl -i -X POST "https://restful-booker.herokuapp.com/booking" -H "Content-Type: application/json" -d "{}"`

## Medium: empty PATCH is accepted

- **Severity:** Medium. A no-op update should be rejected or explicitly documented; accepting it can hide malformed client updates.
- **Reproduce:** `npx playwright test -g "PATCH rejects empty payload"`.
- **Request:** Authenticated `PATCH /booking/{id}` with `{}`.
- **Expected:** HTTP 400 or 422.
- **Actual:** HTTP 200 with the existing booking unchanged.
