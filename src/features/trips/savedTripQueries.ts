import { queryOptions } from '@tanstack/react-query';
import type { SavedTripsStore } from '../../data/persistence/SavedTripsStore';

export const savedTripKeys = {
  all: ['saved-trips'] as const,
  list: () => [...savedTripKeys.all, 'list'] as const,
  detail: (tripId: string) => [...savedTripKeys.all, 'detail', tripId] as const,
};

export function savedTripsQuery(store: SavedTripsStore) {
  return queryOptions({
    queryKey: savedTripKeys.list(),
    queryFn: () => store.list(),
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function savedTripQuery(store: SavedTripsStore, tripId: string) {
  return queryOptions({
    queryKey: savedTripKeys.detail(tripId),
    queryFn: async () => (await store.get(tripId)) ?? null,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
