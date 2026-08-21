import type { AsyncStorage } from '@react-native-async-storage/async-storage';
import type { Trip } from '../../domain/trips';
import { mapTripDto, toTripDto } from '../trips/tripDto';

export type SavedTrip = {
  trip: Trip;
  savedAt: string;
  refreshedAt: string;
};

type Storage = Pick<AsyncStorage, 'getItem' | 'setItem'>;

type StoredSavedTrip = {
  trip: ReturnType<typeof toTripDto>;
  saved_at: string;
  refreshed_at: string;
};

type StoredEnvelope = {
  version: 1;
  trips: StoredSavedTrip[];
};

const storageKey = 'saved-trips';

export class SavedTripsStore {
  private mutationQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly storage: Storage,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list(): Promise<readonly SavedTrip[]> {
    await this.mutationQueue;
    const stored = await this.read();
    return stored.trips.map(mapStoredTrip);
  }

  async get(id: string): Promise<SavedTrip | undefined> {
    const trips = await this.list();
    return trips.find(item => item.trip.id === id);
  }

  save(trip: Trip): Promise<SavedTrip> {
    return this.enqueue(async () => {
      const stored = await this.read();
      const existing = stored.trips.find(item => item.trip.id === trip.id);
      const timestamp = this.now().toISOString();
      const savedAt = existing?.saved_at ?? timestamp;
      const next: StoredSavedTrip = {
        trip: toTripDto(trip),
        saved_at: savedAt,
        refreshed_at: timestamp,
      };
      const remaining = stored.trips.filter(item => item.trip.id !== trip.id);

      await this.write({ version: 1, trips: [next, ...remaining] });
      return mapStoredTrip(next);
    });
  }

  remove(id: string): Promise<void> {
    return this.enqueue(async () => {
      const stored = await this.read();
      const trips = stored.trips.filter(item => item.trip.id !== id);

      if (trips.length !== stored.trips.length) {
        await this.write({ version: 1, trips });
      }
    });
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.mutationQueue.then(operation);
    this.mutationQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  private async read(): Promise<StoredEnvelope> {
    const value = await this.storage.getItem(storageKey);

    if (value === null) {
      return { version: 1, trips: [] };
    }

    try {
      const parsed: unknown = JSON.parse(value);
      return parseEnvelope(parsed);
    } catch (error) {
      throw new Error('Saved trips data is unreadable', { cause: error });
    }
  }

  private async write(value: StoredEnvelope): Promise<void> {
    await this.storage.setItem(storageKey, JSON.stringify(value));
  }
}

function parseEnvelope(value: unknown): StoredEnvelope {
  const envelope = readRecord(value);

  if (envelope.version !== 1 || !Array.isArray(envelope.trips)) {
    throw new Error('Unsupported saved trips format');
  }

  const trips = envelope.trips.map(item => {
    const record = readRecord(item);
    const savedAt = readDate(record.saved_at);
    const refreshedAt = readDate(record.refreshed_at);
    const trip = mapTripDto(record.trip);

    return {
      trip: toTripDto(trip),
      saved_at: savedAt,
      refreshed_at: refreshedAt,
    };
  });

  return { version: 1, trips };
}

function mapStoredTrip(value: StoredSavedTrip): SavedTrip {
  return {
    trip: mapTripDto(value.trip),
    savedAt: value.saved_at,
    refreshedAt: value.refreshed_at,
  };
}

function readRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Expected an object');
  }

  return value as Record<string, unknown>;
}

function readDate(value: unknown): string {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new Error('Expected an ISO date');
  }

  return value;
}
