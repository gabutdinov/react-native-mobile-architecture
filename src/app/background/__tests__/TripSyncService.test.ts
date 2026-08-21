import type { SavedTrip } from '../../../data/persistence/SavedTripsStore';
import { createDemoTripFixtures } from '../../../data/trips/demoFixtures';
import { mapTripDto } from '../../../data/trips/tripDto';
import type { Trip } from '../../../domain/trips';
import { TripSyncService } from '../TripSyncService';

const now = Date.parse('2026-08-21T12:00:00.000Z');
const staleAt = '2026-08-20T12:00:00.000Z';
const freshAt = '2026-08-21T10:00:00.000Z';
const trips = createDemoTripFixtures(new Date(now)).map(mapTripDto);

describe('TripSyncService', () => {
  it('refreshes stale trips and skips fresh records sequentially', async () => {
    const stale = saved(trips[0], staleAt);
    const fresh = saved(trips[1], freshAt);
    const updated = { ...stale.trip, title: 'Updated title' };
    const store = createStore([stale, fresh]);
    const repository = {
      getTrip: jest.fn().mockResolvedValue(updated),
    };
    const service = new TripSyncService(
      store,
      repository,
      6 * 60 * 60 * 1000,
      () => now,
    );

    await expect(service.sync()).resolves.toEqual({
      refreshed: 1,
      skipped: 1,
      failed: 0,
      cancelled: false,
    });
    expect(repository.getTrip).toHaveBeenCalledTimes(1);
    expect(repository.getTrip).toHaveBeenCalledWith(stale.trip.id, undefined);
    expect(store.save).toHaveBeenCalledWith(updated);
  });

  it('continues after a failed request and retains its persisted copy', async () => {
    const first = saved(trips[0], staleAt);
    const second = saved(trips[1], staleAt);
    const store = createStore([first, second]);
    const repository = {
      getTrip: jest
        .fn()
        .mockRejectedValueOnce(new TypeError('Network request failed'))
        .mockResolvedValueOnce(second.trip),
    };
    const service = new TripSyncService(store, repository, 1, () => now);

    await expect(service.sync()).resolves.toEqual({
      refreshed: 1,
      skipped: 0,
      failed: 1,
      cancelled: false,
    });
    expect(store.records).toEqual([first, second]);
    expect(store.save).toHaveBeenCalledTimes(1);
    expect(store.save).toHaveBeenCalledWith(second.trip);
  });

  it('stops cleanly when the operating system cancels the work', async () => {
    const controller = new AbortController();
    const first = saved(trips[0], staleAt);
    const second = saved(trips[1], staleAt);
    const store = createStore([first, second]);
    const repository = {
      getTrip: jest.fn(async (_id: string, signal?: AbortSignal) => {
        controller.abort();
        const error = new Error('The request was aborted');
        error.name = 'AbortError';
        expect(signal?.aborted).toBe(true);
        throw error;
      }),
    };
    const service = new TripSyncService(store, repository, 1, () => now);

    await expect(service.sync(controller.signal)).resolves.toEqual({
      refreshed: 0,
      skipped: 0,
      failed: 0,
      cancelled: true,
    });
    expect(repository.getTrip).toHaveBeenCalledTimes(1);
    expect(store.save).not.toHaveBeenCalled();
  });
});

function saved(trip: Trip, refreshedAt: string): SavedTrip {
  return {
    trip,
    savedAt: '2026-08-01T12:00:00.000Z',
    refreshedAt,
  };
}

function createStore(records: SavedTrip[]) {
  return {
    records,
    list: jest.fn(async () => records),
    save: jest.fn(async (trip: Trip) => {
      const record = records.find(item => item.trip.id === trip.id);

      if (!record) {
        throw new Error('Expected saved trip');
      }

      record.trip = trip;
      return record;
    }),
  };
}
