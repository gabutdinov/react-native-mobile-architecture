import { HttpError } from '../../http';
import { createDemoTripsClient } from '../demoTripsClient';
import { TripsRepository } from '../TripsRepository';

const referenceDate = new Date('2026-08-20T12:00:00.000Z');

describe('TripsRepository with the demo service', () => {
  test('returns the complete upcoming collection without a page cursor', async () => {
    const repository = createRepository({ pageSize: 2 });

    const page = await repository.getTrips({ period: 'upcoming', search: '' });

    expect(page.items).toHaveLength(4);
    expect(page.nextCursor).toBeUndefined();
  });

  test('paginates previous trips without duplicates', async () => {
    const repository = createRepository({ pageSize: 3 });
    const query = { period: 'previous', search: '' } as const;

    const firstPage = await repository.getTrips(query);
    const secondPage = await repository.getTrips(query, firstPage.nextCursor);

    expect(firstPage.items).toHaveLength(3);
    expect(firstPage.nextCursor).toBe('trip_cursor_3');
    expect(secondPage.items).toHaveLength(3);
    expect(secondPage.items.map(trip => trip.id)).not.toEqual(
      expect.arrayContaining(firstPage.items.map(trip => trip.id)),
    );
  });

  test('composes search, destination and status filters', async () => {
    const repository = createRepository();

    await expect(
      repository.getTrips({
        period: 'previous',
        search: 'design',
        destination: 'Berlin',
        status: 'completed',
      }),
    ).resolves.toEqual({
      items: [
        expect.objectContaining({
          id: 'berlin-design-weekend',
          status: 'completed',
        }),
      ],
    });
  });

  test('loads a full trip independently of list state', async () => {
    const repository = createRepository();

    const trip = await repository.getTrip('lisbon-autumn-light');

    expect(trip.destination.city).toBe('Lisbon');
    expect(trip.itinerary).toHaveLength(3);
  });

  test('rejects a malformed cursor as a client error', async () => {
    const repository = createRepository();

    await expect(
      repository.getTrips(
        { period: 'previous', search: '' },
        'not-a-real-cursor',
      ),
    ).rejects.toEqual(new HttpError(400, 'Invalid trip cursor'));
  });

  test('cancels work while the demo service is waiting', async () => {
    const repository = createRepository({ latencyMs: 1_000 });
    const controller = new AbortController();
    const request = repository.getTrips(
      { period: 'upcoming', search: '' },
      undefined,
      controller.signal,
    );

    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });
});

function createRepository(
  options: { pageSize?: number; latencyMs?: number } = {},
) {
  return new TripsRepository(
    createDemoTripsClient({ referenceDate, latencyMs: 0, ...options }),
  );
}
