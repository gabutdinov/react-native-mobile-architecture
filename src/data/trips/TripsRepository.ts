import type { Trip, TripPage, TripQuery, TripStatus } from '../../domain/trips';
import type { JsonClient } from '../http';
import { mapTripDto, mapTripPageDto, type TripSummaryDTO } from './tripDto';

const transportStatuses: Record<TripStatus, TripSummaryDTO['status']> = {
  upcoming: 'planned',
  inProgress: 'active',
  completed: 'completed',
  cancelled: 'cancelled',
};

export class TripsRepository {
  constructor(private readonly client: JsonClient) {}

  async getTrips(
    query: TripQuery,
    cursor?: string,
    signal?: AbortSignal,
  ): Promise<TripPage> {
    const search = query.search.trim();
    const payload = await this.client.get(
      '/trips',
      {
        period: query.period,
        search: search.length > 0 ? search : undefined,
        destination: query.destination,
        status: query.status ? transportStatuses[query.status] : undefined,
        cursor,
      },
      signal,
    );

    return mapTripPageDto(payload);
  }

  async getTrip(id: string, signal?: AbortSignal): Promise<Trip> {
    const payload = await this.client.get(
      `/trips/${encodeURIComponent(id)}`,
      undefined,
      signal,
    );

    return mapTripDto(payload);
  }
}
