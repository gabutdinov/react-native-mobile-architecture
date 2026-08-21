import { QueryClient } from '@tanstack/react-query';
import type { JsonClient } from '../../../data/http';
import { createDemoTripsClient } from '../../../data/trips/demoTripsClient';
import { TripsRepository } from '../../../data/trips/TripsRepository';
import {
  previousTripsQuery,
  tripKeys,
  upcomingTripsQuery,
} from '../tripQueries';

const referenceDate = new Date('2026-08-20T12:00:00.000Z');

describe('trip query options', () => {
  test('builds complete, normalized query identities', () => {
    expect(
      tripKeys.previous({
        period: 'previous',
        search: '  BERLIN ',
        destination: 'Berlin',
        status: 'completed',
      }),
    ).toEqual([
      'trips',
      'collection',
      'infinite',
      'previous',
      'berlin',
      'Berlin',
      'completed',
    ]);
  });

  test('uses the server cursor for infinite query pages', async () => {
    const client = createTestQueryClient();
    const repository = new TripsRepository(
      createDemoTripsClient({ referenceDate, latencyMs: 0, pageSize: 2 }),
    );

    const result = await client.fetchInfiniteQuery({
      ...previousTripsQuery(repository, { period: 'previous', search: '' }),
      pages: 2,
    });

    expect(result.pages).toHaveLength(2);
    expect(result.pageParams).toEqual([null, 'trip_cursor_2']);
    expect(result.pages.flatMap(page => page.items)).toHaveLength(4);
  });

  test('passes TanStack Query cancellation to the transport', async () => {
    let requestSignal: AbortSignal | undefined;
    const waitingClient: JsonClient = {
      get: (_path, _query, signal) => {
        requestSignal = signal;

        return new Promise((_resolve, reject) => {
          signal?.addEventListener(
            'abort',
            () => {
              const error = new Error('aborted');
              error.name = 'AbortError';
              reject(error);
            },
            { once: true },
          );
        });
      },
    };
    const client = createTestQueryClient();
    const options = upcomingTripsQuery(new TripsRepository(waitingClient), {
      period: 'upcoming',
      search: 'ber',
    });
    const request = client.fetchQuery(options);

    await Promise.resolve();
    await client.cancelQueries({ queryKey: options.queryKey });

    expect(requestSignal?.aborted).toBe(true);
    await expect(request).rejects.toBeDefined();
    expect(client.getQueryData(options.queryKey)).toBeUndefined();
  });
});

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });
}
