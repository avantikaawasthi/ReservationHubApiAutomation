import { test as base, expect } from '@playwright/test';
import { BookingApi } from '../pages/BookingApi';
import { Booking, newBooking } from '../test-data/booking-data';

type Fixtures = { api: BookingApi; bookingData: Booking; savedBooking: { bookingid: number; booking: Booking } };

const test = base.extend<Fixtures>({
  api: async ({ request }, use) => use(new BookingApi(request)),
  bookingData: async ({}, use) => use(newBooking()),
  savedBooking: async ({ api, bookingData }, use) => {
    const created = await api.createBooking(bookingData);
    await use(created);
    await api.cleanup(created.bookingid);
  },
});

test.describe('Health and response contracts', () => {
  test('GET /ping returns the documented response', async ({ api }) => {
    const response = await api.ping();
    expect(response.status()).toBe(201);
    expect((await response.text()).trim().toLowerCase()).toBe('created');
  });

  test('booking list is an array of booking IDs', async ({ api }) => {
    const response = await api.list();
    expect(response.status()).toBe(200);
    const rows = await response.json();
    expect(Array.isArray(rows)).toBe(true);
    expect(rows.every((row: unknown) => typeof row === 'object' && row !== null &&
      Number.isInteger((row as { bookingid?: unknown }).bookingid))).toBe(true);
  });

  test('unknown booking returns 404', async ({ api }) => {
    const response = await api.get(2147483647);
    expect(response.status()).toBe(404);
    expect((await response.text()).toLowerCase()).toContain('not found');
  });
});

test.describe('Authentication', () => {
  test('valid credentials return a non-empty token', async ({ api }) => {
    expect(await api.getToken()).toBeTruthy();
  });

  const invalidCredentials: Array<[string, Record<string, unknown>]> = [
    ['wrong password', { username: 'admin', password: 'wrong' }],
    ['wrong username', { username: 'wrong', password: 'password123' }],
    ['empty body', {}],
    ['missing password', { username: 'admin' }],
  ];
  for (const [label, credentials] of invalidCredentials) {
    test(`rejects ${label}`, async ({ api }) => {
      const response = await api.authenticate(credentials);
      expect([200, 400, 401, 403]).toContain(response.status());
      if (response.status() === 200) expect((await response.json()).token).toBeUndefined();
    });
  }

  test('PUT rejects missing authentication', async ({ api, savedBooking }) => {
    const response = await api.update(savedBooking.bookingid,
      { ...savedBooking.booking, firstname: 'NoAuth' });
    expect([401, 403]).toContain(response.status());
  });

  test('PUT rejects an invalid token', async ({ api, savedBooking }) => {
    const response = await api.update(savedBooking.bookingid,
      { ...savedBooking.booking, firstname: 'BadToken' }, 'not-a-real-token');
    expect([401, 403]).toContain(response.status());
  });
});

test.describe('Booking CRUD and filters', () => {
  test('create returns ID and complete booking object', async ({ api, bookingData }) => {
    const response = await api.create(bookingData);
    let createdId: number | undefined;
    try {
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.bookingid).toEqual(expect.any(Number));
      createdId = body.bookingid;
      expect(body.booking).toEqual(bookingData);
    } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
  });

  test('read returns the created booking', async ({ api, savedBooking }) => {
    const response = await api.get(savedBooking.bookingid);
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(savedBooking.booking);
  });

  test('PUT replaces all fields and persists the result', async ({ api, savedBooking }) => {
    const replacement = { ...savedBooking.booking, firstname: 'Replaced', totalprice: 211 };
    const response = await api.update(savedBooking.bookingid, replacement, await api.getToken());
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(replacement);
    expect(await (await api.get(savedBooking.bookingid)).json()).toEqual(replacement);
  });

  test('PATCH changes only supplied fields', async ({ api, savedBooking }) => {
    const response = await api.patch(savedBooking.bookingid, { firstname: 'Patched' }, await api.getToken());
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ ...savedBooking.booking, firstname: 'Patched' });
  });

  test('DELETE requires auth and removes the booking', async ({ api, savedBooking }) => {
    const unauthenticated = await api.delete(savedBooking.bookingid);
    expect([401, 403]).toContain(unauthenticated.status());
    const deleted = await api.delete(savedBooking.bookingid, await api.getToken());
    expect([200, 201]).toContain(deleted.status());
    expect((await api.get(savedBooking.bookingid)).status()).toBe(404);
  });

  for (const filter of ['names', 'dates'] as const) {
    test(`${filter} filters return matching booking`, async ({ api, savedBooking }) => {
      const filters = filter === 'names'
        ? { firstname: savedBooking.booking.firstname, lastname: savedBooking.booking.lastname }
        : savedBooking.booking.bookingdates;

      if (filter === 'dates') {
        // Prove the fixture record exists before attributing a miss to date filtering.
        const readBack = await api.get(savedBooking.bookingid);
        expect(readBack.status(), `Created booking ${savedBooking.bookingid} should still exist before filtering`)
          .toBe(200);
        expect((await readBack.json()).bookingdates).toEqual(savedBooking.booking.bookingdates);
      }

      const response = await api.list(filters);
      expect(response.status()).toBe(200);
      const ids = (await response.json()).map((row: { bookingid: number }) => row.bookingid);
      expect(ids, `${filter} filter ${JSON.stringify(filters)} should include booking ${savedBooking.bookingid}; received IDs: ${JSON.stringify(ids)}`)
        .toContain(savedBooking.bookingid);
    });
  }
});

test.describe('Negative and boundary input checks', () => {
  const invalidPayloads: Array<[string, Record<string, unknown>]> = [
    ['empty payload', {}],
    ['missing required fields', { firstname: 'Only' }],
    ['wrong types', {
      firstname: 'WrongType', lastname: 'Case', totalprice: 'cheap', depositpaid: 'yes',
      bookingdates: { checkin: '2031-04-10', checkout: '2031-04-14' },
    }],
    ['malformed dates', {
      firstname: 'BadDate', lastname: 'Case', totalprice: 50, depositpaid: true,
      bookingdates: { checkin: 'not-a-date', checkout: 'also-bad' },
    }],
    ['checkout before check-in', {
      firstname: 'Reversed', lastname: 'Dates', totalprice: 50, depositpaid: false,
      bookingdates: { checkin: '2031-04-15', checkout: '2031-04-10' },
    }],
  ];
  for (const [label, payload] of invalidPayloads) {
    test(`creation rejects ${label}`, async ({ api }) => {
      const response = await api.create(payload);
      let createdId: number | undefined;
      if (response.status() === 200) {
        try { createdId = (await response.json()).bookingid; } catch { /* malformed body is asserted below */ }
      }
      try {
        expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
      } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
    });
  }

  for (const price of [-1, 0]) {
    test(`creation rejects totalprice ${price}`, async ({ api, bookingData }) => {
      const response = await api.create({ ...bookingData, totalprice: price });
      let createdId: number | undefined;
      if (response.status() === 200) {
        try { createdId = (await response.json()).bookingid; } catch { /* response assertion below will show failure */ }
      }
      try {
        expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
      } finally { if (Number.isInteger(createdId)) await api.cleanup(createdId!); }
    });
  }

  test('PUT rejects checkout before check-in', async ({ api, savedBooking }) => {
    const invalid = { ...savedBooking.booking,
      bookingdates: { checkin: '2031-05-20', checkout: '2031-05-19' } };
    const response = await api.update(savedBooking.bookingid, invalid, await api.getToken());
    expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
  });

  test('malformed booking ID is not successful', async ({ api }) => {
    const response = await api.get('not-an-id');
    expect([400, 404]).toContain(response.status());
  });

  test('PATCH rejects empty payload', async ({ api, savedBooking }) => {
    const response = await api.patch(savedBooking.bookingid, {}, await api.getToken());
    expect([400, 422], `Unexpected response body: ${await response.text()}`).toContain(response.status());
  });
});
