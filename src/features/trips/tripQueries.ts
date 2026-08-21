import {
  infiniteQueryOptions,
  queryOptions,
  type InfiniteData,
} from '@tanstack/react-query';
import type { TripsRepository } from '../../data/trips/TripsRepository';
import type { TripPage, TripQuery } from '../../domain/trips';

export const tripKeys = {
  all: ['trips'] as const,
  collections: () => [...tripKeys.all, 'collection'] as const,
  upcoming: (query: TripQuery) =>
    [...tripKeys.collections(), 'page', ...queryIdentity(query)] as const,
  previous: (query: TripQuery) =>
    [...tripKeys.collections(), 'infinite', ...queryIdentity(query)] as const,
  details: () => [...tripKeys.all, 'detail'] as const,
  detail: (id: string) => [...tripKeys.details(), id] as const,
};

export function upcomingTripsQuery(
  repository: TripsRepository,
  query: TripQuery,
) {
  return queryOptions({
    queryKey: tripKeys.upcoming(query),
    queryFn: ({ signal }) => repository.getTrips(query, undefined, signal),
  });
}

export function previousTripsQuery(
  repository: TripsRepository,
  query: TripQuery,
) {
  return infiniteQueryOptions<
    TripPage,
    Error,
    InfiniteData<TripPage, string | null>,
    ReturnType<typeof tripKeys.previous>,
    string | null
  >({
    queryKey: tripKeys.previous(query),
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      repository.getTrips(query, pageParam ?? undefined, signal),
    getNextPageParam: lastPage => lastPage.nextCursor ?? null,
  });
}

export function tripDetailsQuery(repository: TripsRepository, id: string) {
  return queryOptions({
    queryKey: tripKeys.detail(id),
    queryFn: ({ signal }) => repository.getTrip(id, signal),
    staleTime: 10 * 60 * 1000,
  });
}

function queryIdentity(query: TripQuery) {
  return [
    query.period,
    query.search.trim().toLowerCase(),
    query.destination ?? null,
    query.status ?? null,
  ] as const;
}
