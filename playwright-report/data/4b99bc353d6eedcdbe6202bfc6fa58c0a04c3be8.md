# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: booking-api.spec.ts >> Negative and boundary input checks >> creation rejects checkout before check-in
- Location: tests\booking-api.spec.ts:154:5

# Error details

```
Error: Unexpected response body: {"bookingid":996,"booking":{"firstname":"Reversed","lastname":"Dates","totalprice":50,"depositpaid":false,"bookingdates":{"checkin":"2031-04-15","checkout":"2031-04-10"}}}

expect(received).toContain(expected) // indexOf

Expected value: 200
Received array: [400, 422]
```

# Test source

```ts
  61  |       { ...savedBooking.booking, firstname: 'NoAuth' });
  62  |     expect([401, 403]).toContain(response.status());
  63  |   });
  64  | 
  65  |   test('PUT rejects an invalid token', async ({ api, savedBooking }) => {
  66  |     const response = await api.update(savedBooking.bookingid,
  67  |       { ...savedBooking.booking, firstname: 'BadToken' }, 'not-a-real-token');
  68  |     expect([401, 403]).toContain(response.status());
  69  |   });
  70  | });
  71  | 
  72  | test.describe('Booking CRUD and filters', () => {
  73  |   test('create returns ID and complete booking object', async ({ api, bookingData }) => {
  74  |     const response = await api.create(bookingData);
  75  |     let createdId: number | undefined;
  76  |     try {
  77  |       expect(response.status()).toBe(200);
  78  |       const body = await response.json();
  79  |       expect(body.bookingid).toEqual(expect.any(Number));
  80  |       createdId = body.bookingid;
  81  |       expect(body.booking).toEqual(bookingData);
  82  |     } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
  83  |   });
  84  | 
  85  |   test('read returns the created booking', async ({ api, savedBooking }) => {
  86  |     const response = await api.get(savedBooking.bookingid);
  87  |     expect(response.status()).toBe(200);
  88  |     expect(await response.json()).toEqual(savedBooking.booking);
  89  |   });
  90  | 
  91  |   test('PUT replaces all fields and persists the result', async ({ api, savedBooking }) => {
  92  |     const replacement = { ...savedBooking.booking, firstname: 'Replaced', totalprice: 211 };
  93  |     const response = await api.update(savedBooking.bookingid, replacement, await api.getToken());
  94  |     expect(response.status()).toBe(200);
  95  |     expect(await response.json()).toEqual(replacement);
  96  |     expect(await (await api.get(savedBooking.bookingid)).json()).toEqual(replacement);
  97  |   });
  98  | 
  99  |   test('PATCH changes only supplied fields', async ({ api, savedBooking }) => {
  100 |     const response = await api.patch(savedBooking.bookingid, { firstname: 'Patched' }, await api.getToken());
  101 |     expect(response.status()).toBe(200);
  102 |     expect(await response.json()).toEqual({ ...savedBooking.booking, firstname: 'Patched' });
  103 |   });
  104 | 
  105 |   test('DELETE requires auth and removes the booking', async ({ api, savedBooking }) => {
  106 |     const unauthenticated = await api.delete(savedBooking.bookingid);
  107 |     expect([401, 403]).toContain(unauthenticated.status());
  108 |     const deleted = await api.delete(savedBooking.bookingid, await api.getToken());
  109 |     expect([200, 201]).toContain(deleted.status());
  110 |     expect((await api.get(savedBooking.bookingid)).status()).toBe(404);
  111 |   });
  112 | 
  113 |   for (const filter of ['names', 'dates'] as const) {
  114 |     test(`${filter} filters return matching booking`, async ({ api, savedBooking }) => {
  115 |       const filters = filter === 'names'
  116 |         ? { firstname: savedBooking.booking.firstname, lastname: savedBooking.booking.lastname }
  117 |         : savedBooking.booking.bookingdates;
  118 | 
  119 |       if (filter === 'dates') {
  120 |         // Prove the fixture record exists before attributing a miss to date filtering.
  121 |         const readBack = await api.get(savedBooking.bookingid);
  122 |         expect(readBack.status(), `Created booking ${savedBooking.bookingid} should still exist before filtering`)
  123 |           .toBe(200);
  124 |         expect((await readBack.json()).bookingdates).toEqual(savedBooking.booking.bookingdates);
  125 |       }
  126 | 
  127 |       const response = await api.list(filters);
  128 |       expect(response.status()).toBe(200);
  129 |       const ids = (await response.json()).map((row: { bookingid: number }) => row.bookingid);
  130 |       expect(ids, `${filter} filter ${JSON.stringify(filters)} should include booking ${savedBooking.bookingid}; received IDs: ${JSON.stringify(ids)}`)
  131 |         .toContain(savedBooking.bookingid);
  132 |     });
  133 |   }
  134 | });
  135 | 
  136 | test.describe('Negative and boundary input checks', () => {
  137 |   const invalidPayloads: Array<[string, Record<string, unknown>]> = [
  138 |     ['empty payload', {}],
  139 |     ['missing required fields', { firstname: 'Only' }],
  140 |     ['wrong types', {
  141 |       firstname: 'WrongType', lastname: 'Case', totalprice: 'cheap', depositpaid: 'yes',
  142 |       bookingdates: { checkin: '2031-04-10', checkout: '2031-04-14' },
  143 |     }],
  144 |     ['malformed dates', {
  145 |       firstname: 'BadDate', lastname: 'Case', totalprice: 50, depositpaid: true,
  146 |       bookingdates: { checkin: 'not-a-date', checkout: 'also-bad' },
  147 |     }],
  148 |     ['checkout before check-in', {
  149 |       firstname: 'Reversed', lastname: 'Dates', totalprice: 50, depositpaid: false,
  150 |       bookingdates: { checkin: '2031-04-15', checkout: '2031-04-10' },
  151 |     }],
  152 |   ];
  153 |   for (const [label, payload] of invalidPayloads) {
  154 |     test(`creation rejects ${label}`, async ({ api }) => {
  155 |       const response = await api.create(payload);
  156 |       let createdId: number | undefined;
  157 |       if (response.status() === 200) {
  158 |         try { createdId = (await response.json()).bookingid; } catch { /* malformed body is asserted below */ }
  159 |       }
  160 |       try {
> 161 |         expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
      |                                                                                  ^ Error: Unexpected response body: {"bookingid":996,"booking":{"firstname":"Reversed","lastname":"Dates","totalprice":50,"depositpaid":false,"bookingdates":{"checkin":"2031-04-15","checkout":"2031-04-10"}}}
  162 |       } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
  163 |     });
  164 |   }
  165 | 
  166 |   for (const price of [-1, 0]) {
  167 |     test(`creation rejects totalprice ${price}`, async ({ api, bookingData }) => {
  168 |       const response = await api.create({ ...bookingData, totalprice: price });
  169 |       let createdId: number | undefined;
  170 |       if (response.status() === 200) {
  171 |         try { createdId = (await response.json()).bookingid; } catch { /* response assertion below will show failure */ }
  172 |       }
  173 |       try {
  174 |         expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
  175 |       } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
  176 |     });
  177 |   }
  178 | 
  179 |   test('PUT rejects checkout before check-in', async ({ api, savedBooking }) => {
  180 |     const invalid = { ...savedBooking.booking,
  181 |       bookingdates: { checkin: '2031-05-20', checkout: '2031-05-19' } };
  182 |     const response = await api.update(savedBooking.bookingid, invalid, await api.getToken());
  183 |     expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
  184 |   });
  185 | 
  186 |   test('malformed booking ID is not successful', async ({ api }) => {
  187 |     const response = await api.get('not-an-id');
  188 |     expect([400, 404]).toContain(response.status());
  189 |   });
  190 | 
  191 |   test('PATCH rejects empty payload', async ({ api, savedBooking }) => {
  192 |     const response = await api.patch(savedBooking.bookingid, {}, await api.getToken());
  193 |     expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
  194 |   });
  195 | });
  196 | 
```