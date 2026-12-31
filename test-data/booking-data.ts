import { randomUUID } from 'node:crypto';

export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds?: string;
}

export function newBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    firstname: 'QA',
    lastname: `Run${randomUUID().slice(0, 8)}`,
    totalprice: 173,
    depositpaid: true,
    bookingdates: { checkin: '2031-04-10', checkout: '2031-04-14' },
    additionalneeds: 'Breakfast',
    ...overrides,
  };
}
