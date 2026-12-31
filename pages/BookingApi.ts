import { APIRequestContext, APIResponse } from '@playwright/test';
import { Booking } from '../test-data/booking-data';
import { config } from '../utils/config';

export interface CreatedBooking { bookingid: number; booking: Booking }

/** API page object. Reusable endpoint paths, auth headers, and CRUD operations live here. */
export class BookingApi {
  constructor(private readonly request: APIRequestContext) {}

  private url(path: string): string { return `${config.baseUrl}${path}`; }

  ping(): Promise<APIResponse> { return this.request.get(this.url('/ping')); }

  authenticate(credentials: Record<string, unknown> = config.credentials): Promise<APIResponse> {
    return this.request.post(this.url('/auth'), { data: credentials });
  }

  async getToken(): Promise<string> {
    const response = await this.authenticate();
    if (response.status() !== 200) throw new Error(`Auth failed (${response.status()}): ${await response.text()}`);
    const body = await response.json();
    if (typeof body.token !== 'string' || !body.token) throw new Error(`Auth response has no token: ${JSON.stringify(body)}`);
    return body.token;
  }

  list(filters?: Record<string, string>): Promise<APIResponse> {
    return this.request.get(this.url('/booking'), filters ? { params: filters } : undefined);
  }

  get(id: number | string): Promise<APIResponse> {
    return this.request.get(this.url(`/booking/${id}`));
  }

  create(payload: Booking | Record<string, unknown>): Promise<APIResponse> {
    return this.request.post(this.url('/booking'), { data: payload });
  }

  update(id: number, payload: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(this.url(`/booking/${id}`), {
      data: payload, headers: token ? { Cookie: `token=${token}` } : undefined,
    });
  }

  patch(id: number, payload: Partial<Booking>, token?: string): Promise<APIResponse> {
    return this.request.patch(this.url(`/booking/${id}`), {
      data: payload, headers: token ? { Cookie: `token=${token}` } : undefined,
    });
  }

  delete(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(this.url(`/booking/${id}`), {
      headers: token ? { Cookie: `token=${token}` } : undefined,
    });
  }

  async createBooking(payload: Booking): Promise<CreatedBooking> {
    const response = await this.create(payload);
    if (response.status() !== 200) throw new Error(`Create failed (${response.status()}): ${await response.text()}`);
    const body = await response.json();
    if (!Number.isInteger(body.bookingid)) throw new Error(`Invalid create response: ${JSON.stringify(body)}`);
    return { bookingid: body.bookingid, booking: payload };
  }

  async cleanup(id: number): Promise<void> {
    try { await this.delete(id, await this.getToken()); }
    catch { /* Shared service reset/network errors must not hide the test result. */ }
  }
}
