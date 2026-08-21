import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { SavedTripsStore } from '../../data/persistence/SavedTripsStore';
import type { TripsRepository } from '../../data/trips/TripsRepository';
import { savedTripKeys, savedTripQuery } from './savedTripQueries';
import { tripDetailsQuery } from './tripQueries';

export function useTripAvailability(
  repository: TripsRepository,
  store: SavedTripsStore,
  tripId: string,
) {
  const queryClient = useQueryClient();
  const remote = useQuery(tripDetailsQuery(repository, tripId));
  const saved = useQuery(savedTripQuery(store, tripId));
  const savedAt = saved.data?.savedAt;
  const savedRefreshedAt = saved.data?.refreshedAt;

  useEffect(() => {
    if (!remote.data || !savedAt || !savedRefreshedAt) {
      return;
    }

    if (Date.parse(savedRefreshedAt) >= remote.dataUpdatedAt) {
      return;
    }

    let active = true;
    const trip = remote.data;

    store
      .save(trip)
      .then(record => {
        if (active) {
          queryClient.setQueryData(savedTripKeys.detail(tripId), record);
          queryClient.invalidateQueries({ queryKey: savedTripKeys.list() });
        }
      })
      .catch(() => {
        console.warn('Could not refresh a saved trip.');
      });

    return () => {
      active = false;
    };
  }, [
    queryClient,
    remote.data,
    remote.dataUpdatedAt,
    savedAt,
    savedRefreshedAt,
    store,
    tripId,
  ]);

  const trip = remote.data ?? saved.data?.trip;

  return {
    trip,
    remoteError: remote.error,
    savedRecord: saved.data ?? undefined,
    isPending: !trip && (remote.isPending || saved.isPending),
    isShowingSavedCopy: remote.data === undefined && saved.data != null,
  };
}
