import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  savedTripsStore,
  tripSyncService,
} from '../dependencies';
import type { SavedTripsStore } from '../../data/persistence/SavedTripsStore';
import { savedTripKeys, savedTripsQuery } from '../../features/trips/savedTripQueries';
import type { TripSyncService } from './TripSyncService';
import {
  backgroundSyncScheduler,
  type BackgroundSyncScheduler,
} from './backgroundSyncScheduler';

type Props = {
  scheduler?: BackgroundSyncScheduler;
  store?: SavedTripsStore;
  syncService?: Pick<TripSyncService, 'sync'>;
};

export function BackgroundSyncController({
  scheduler = backgroundSyncScheduler,
  store = savedTripsStore,
  syncService = tripSyncService,
}: Props) {
  const queryClient = useQueryClient();
  const saved = useQuery(savedTripsQuery(store));
  const savedCount = saved.data?.length;

  useEffect(() => {
    if (savedCount === undefined) {
      return;
    }

    let active = true;

    scheduler
      .isAvailable()
      .then(available => {
        if (!active || !available) {
          return;
        }

        return savedCount > 0 ? scheduler.schedule() : scheduler.cancel();
      })
      .catch(() => {
        console.warn('Could not update background refresh scheduling.');
      });

    return () => {
      active = false;
    };
  }, [savedCount, scheduler]);

  useEffect(() => {
    let current:
      | { requestId: string; controller: AbortController }
      | undefined;

    async function run(requestId: string) {
      if (current?.requestId === requestId) {
        return;
      }

      current?.controller.abort();
      const job = { requestId, controller: new AbortController() };
      current = job;
      let succeeded = false;

      try {
        const result = await syncService.sync(job.controller.signal);
        succeeded = !result.cancelled && result.failed === 0;
        await queryClient.invalidateQueries({ queryKey: savedTripKeys.all });
      } finally {
        scheduler.complete(requestId, succeeded);

        if (current === job) {
          current = undefined;
        }
      }
    }

    const requested = scheduler.onSyncRequested(request => {
      run(request.requestId).catch(() => {
        console.warn('Background refresh did not complete.');
      });
    });
    const expired = scheduler.onSyncExpired(request => {
      if (current?.requestId === request.requestId) {
        current.controller.abort();
      }
    });

    scheduler
      .getPendingRequest()
      .then(request => {
        if (request) {
          return run(request.requestId);
        }
      })
      .catch(() => {
        console.warn('Could not inspect pending background refresh work.');
      });

    return () => {
      requested.remove();
      expired.remove();
      current?.controller.abort();
    };
  }, [queryClient, scheduler, syncService]);

  return null;
}
