import type { AsyncStorage } from '@react-native-async-storage/async-storage';
import { SavedTripsStore } from '../SavedTripsStore';
import { createDemoTripFixtures } from '../../trips/demoFixtures';
import { mapTripDto } from '../../trips/tripDto';

const trip = mapTripDto(
  createDemoTripFixtures(new Date('2026-08-20T12:00:00.000Z'))[1],
);

test('saves a complete trip and reads it after a cold store instance', async () => {
  const storage = createMemoryStorage();
  const savedAt = new Date('2026-08-20T14:00:00.000Z');
  const writer = new SavedTripsStore(storage, () => savedAt);

  await writer.save(trip);
  const coldReader = new SavedTripsStore(storage);

  expect(await coldReader.list()).toEqual([
    {
      trip,
      savedAt: savedAt.toISOString(),
      refreshedAt: savedAt.toISOString(),
    },
  ]);
});

test('refreshes the persisted trip while preserving when it was saved', async () => {
  const storage = createMemoryStorage();
  let now = new Date('2026-08-20T14:00:00.000Z');
  const store = new SavedTripsStore(storage, () => now);
  await store.save({ ...trip, title: 'Old saved title' });

  now = new Date('2026-08-22T09:30:00.000Z');
  await store.save(trip);

  expect(await store.get(trip.id)).toEqual({
    trip,
    savedAt: '2026-08-20T14:00:00.000Z',
    refreshedAt: '2026-08-22T09:30:00.000Z',
  });
});

test('removes only the requested saved trip', async () => {
  const storage = createMemoryStorage();
  const store = new SavedTripsStore(storage);
  await store.save(trip);
  await store.save({ ...trip, id: 'another-trip', title: 'Another trip' });

  await store.remove(trip.id);

  expect((await store.list()).map(item => item.trip.id)).toEqual([
    'another-trip',
  ]);
});

test('serializes overlapping writes so a later removal wins', async () => {
  const storage = createMemoryStorage();
  const store = new SavedTripsStore(storage);

  const saving = store.save(trip);
  const removing = store.remove(trip.id);
  await Promise.all([saving, removing]);

  expect(await store.get(trip.id)).toBeUndefined();
});

test('rejects corrupted persisted data instead of returning partial content', async () => {
  const storage = createMemoryStorage();
  await storage.setItem('saved-trips', '{broken-json');

  await expect(new SavedTripsStore(storage).list()).rejects.toThrow(
    'Saved trips data is unreadable',
  );
});

function createMemoryStorage(): Pick<AsyncStorage, 'getItem' | 'setItem'> {
  const values = new Map<string, string>();

  return {
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
  };
}
