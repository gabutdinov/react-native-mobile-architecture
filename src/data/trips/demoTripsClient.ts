import type { JsonClient } from '../http';
import { HttpError } from '../http';
import { createDemoTripFixtures, toTripSummaryDto } from './demoFixtures';
import type { TripDTO, TripSummaryDTO } from './tripDto';

export type DemoScenario =
  | 'normal'
  | 'empty'
  | 'offline'
  | 'firstPageError'
  | 'refreshError'
  | 'nextPageError'
  | 'missingTrip';

export type DemoTripsOptions = {
  latencyMs?: number;
  pageSize?: number;
  referenceDate?: Date;
  scenario?: DemoScenario;
};

export function createDemoTripsClient({
  latencyMs = 350,
  pageSize = 3,
  referenceDate = new Date(),
  scenario = 'normal',
}: DemoTripsOptions = {}): JsonClient {
  const trips = createDemoTripFixtures(referenceDate);
  const loadedPeriods = new Set<string>();

  return {
    async get(path, query = {}, signal) {
      await waitForLatency(latencyMs, signal);

      if (scenario === 'offline') {
        throw new TypeError('Network request failed');
      }

      if (path === '/trips') {
        const cursor = readQueryString(query.cursor);
        const period = readQueryString(query.period);

        if (scenario === 'firstPageError' && cursor === undefined) {
          throw new HttpError(
            503,
            'The demo service is temporarily unavailable',
          );
        }

        if (scenario === 'nextPageError' && cursor !== undefined) {
          throw new HttpError(503, 'The next page is temporarily unavailable');
        }

        if (scenario === 'refreshError' && cursor === undefined && period) {
          if (loadedPeriods.has(period)) {
            throw new HttpError(503, 'The demo refresh is unavailable');
          }

          loadedPeriods.add(period);
        }

        return listTrips(
          scenario === 'empty' ? [] : trips,
          query,
          cursor,
          pageSize,
        );
      }

      if (path.startsWith('/trips/')) {
        const id = decodeURIComponent(path.slice('/trips/'.length));
        const trip = trips.find(candidate => candidate.id === id);

        if (scenario === 'missingTrip' || !trip) {
          throw new HttpError(404, 'Trip not found');
        }

        return trip;
      }

      throw new HttpError(404, 'Route not found');
    },
  };
}

function listTrips(
  trips: readonly TripDTO[],
  query: Readonly<Record<string, string | number | boolean | undefined>>,
  cursor: string | undefined,
  pageSize: number,
): { items: TripSummaryDTO[]; next_cursor: string | null } {
  const period = readQueryString(query.period);

  if (period !== 'upcoming' && period !== 'previous') {
    throw new HttpError(400, 'A valid trip period is required');
  }

  const search = readQueryString(query.search)?.trim().toLocaleLowerCase();
  const destination = readQueryString(query.destination)?.toLocaleLowerCase();
  const status = readQueryString(query.status);
  const offset = parseCursor(cursor);
  const filtered = trips
    .filter(trip =>
      period === 'upcoming'
        ? trip.status === 'planned' || trip.status === 'active'
        : trip.status === 'completed' || trip.status === 'cancelled',
    )
    .filter(trip => {
      if (!search) {
        return true;
      }

      return [
        trip.title,
        trip.destination.city,
        trip.destination.country,
        trip.overview,
      ].some(value => value.toLocaleLowerCase().includes(search));
    })
    .filter(
      trip =>
        !destination ||
        trip.destination.city.toLocaleLowerCase() === destination,
    )
    .filter(trip => !status || trip.status === status)
    .sort((left, right) => {
      const difference =
        Date.parse(left.start_date) - Date.parse(right.start_date);
      return period === 'upcoming' ? difference : -difference;
    });
  const limit = period === 'upcoming' ? filtered.length : pageSize;
  const items = filtered.slice(offset, offset + limit).map(toTripSummaryDto);
  const nextOffset = offset + items.length;

  return {
    items,
    next_cursor:
      nextOffset < filtered.length ? `trip_cursor_${nextOffset}` : null,
  };
}

function parseCursor(cursor: string | undefined): number {
  if (cursor === undefined) {
    return 0;
  }

  const match = /^trip_cursor_(\d+)$/.exec(cursor);
  const offset = match?.[1] ? Number(match[1]) : Number.NaN;

  if (!Number.isSafeInteger(offset)) {
    throw new HttpError(400, 'Invalid trip cursor');
  }

  return offset;
}

function readQueryString(value: string | number | boolean | undefined) {
  return typeof value === 'string' ? value : undefined;
}

function waitForLatency(
  milliseconds: number,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(abortError());
  }

  if (milliseconds <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort);
      resolve();
    }, milliseconds);
    const handleAbort = () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', handleAbort);
      reject(abortError());
    };

    signal?.addEventListener('abort', handleAbort, { once: true });
  });
}

function abortError(): Error {
  const error = new Error('The request was aborted');
  error.name = 'AbortError';
  return error;
}
