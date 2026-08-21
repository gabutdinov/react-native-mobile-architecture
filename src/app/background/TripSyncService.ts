import type {
  SavedTrip,
  SavedTripsStore,
} from '../../data/persistence/SavedTripsStore';
import type { TripsRepository } from '../../data/trips/TripsRepository';

type SavedTrips = Pick<SavedTripsStore, 'list' | 'save'>;
type TripSource = Pick<TripsRepository, 'getTrip'>;

export type TripSyncResult = {
  refreshed: number;
  skipped: number;
  failed: number;
  cancelled: boolean;
};

const defaultStaleAfterMs = 6 * 60 * 60 * 1000;

export class TripSyncService {
  constructor(
    private readonly store: SavedTrips,
    private readonly repository: TripSource,
    private readonly staleAfterMs = defaultStaleAfterMs,
    private readonly now: () => number = Date.now,
  ) {}

  async sync(signal?: AbortSignal): Promise<TripSyncResult> {
    const savedTrips = await this.store.list();
    const result: TripSyncResult = {
      refreshed: 0,
      skipped: 0,
      failed: 0,
      cancelled: false,
    };

    for (const savedTrip of savedTrips) {
      if (signal?.aborted) {
        result.cancelled = true;
        break;
      }

      if (!this.isStale(savedTrip)) {
        result.skipped += 1;
        continue;
      }

      try {
        const freshTrip = await this.repository.getTrip(
          savedTrip.trip.id,
          signal,
        );
        await this.store.save(freshTrip);
        result.refreshed += 1;
      } catch (error) {
        if (signal?.aborted || isAbortError(error)) {
          result.cancelled = true;
          break;
        }

        result.failed += 1;
      }
    }

    return result;
  }

  private isStale(savedTrip: SavedTrip): boolean {
    return this.now() - Date.parse(savedTrip.refreshedAt) >= this.staleAfterMs;
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}
