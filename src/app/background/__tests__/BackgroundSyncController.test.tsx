import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { SavedTripsStore } from '../../../data/persistence/SavedTripsStore';
import { createDemoTripFixtures } from '../../../data/trips/demoFixtures';
import { mapTripDto } from '../../../data/trips/tripDto';
import type { BackgroundSyncRequest } from '../../../../specs/NativeBackgroundSyncScheduler';
import { BackgroundSyncController } from '../BackgroundSyncController';
import type { BackgroundSyncScheduler } from '../backgroundSyncScheduler';

describe('BackgroundSyncController', () => {
  it('schedules saved-trip work and completes a native request after sync', async () => {
    const store = createStore();
    await store.save(
      mapTripDto(createDemoTripFixtures(new Date('2026-08-21T12:00:00Z'))[0]),
    );
    let requested: ((request: BackgroundSyncRequest) => void) | undefined;
    const scheduler: BackgroundSyncScheduler = {
      isAvailable: jest.fn().mockResolvedValue(true),
      schedule: jest.fn().mockResolvedValue(undefined),
      cancel: jest.fn().mockResolvedValue(undefined),
      getPendingRequest: jest.fn().mockResolvedValue(null),
      complete: jest.fn(),
      onSyncRequested: jest.fn(listener => {
        requested = listener;
        return { remove: jest.fn() };
      }),
      onSyncExpired: jest.fn(() => ({ remove: jest.fn() })),
    };
    const syncService = {
      sync: jest.fn().mockResolvedValue({
        refreshed: 1,
        skipped: 0,
        failed: 0,
        cancelled: false,
      }),
    };

    const view = await render(
      <BackgroundSyncController
        scheduler={scheduler}
        store={store}
        syncService={syncService}
      />,
      { wrapper: createQueryWrapper() },
    );

    await settleUi();
    expect(scheduler.schedule).toHaveBeenCalledTimes(1);

    await settleUi(() => requested?.({ requestId: 'ios-request-1' }));

    await waitFor(() =>
      expect(scheduler.complete).toHaveBeenCalledWith('ios-request-1', true),
    );
    expect(syncService.sync).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(scheduler.cancel).not.toHaveBeenCalled();
    view.unmount();
  });
});

async function settleUi(action?: () => void) {
  await act(async () => {
    action?.();
    await new Promise<void>(resolve => setTimeout(resolve, 50));
  });
}

function createStore() {
  const values = new Map<string, string>();

  return new SavedTripsStore({
    getItem: jest.fn(async key => values.get(key) ?? null),
    setItem: jest.fn(async (key, value) => {
      values.set(key, value);
    }),
  });
}

function createQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { gcTime: Number.POSITIVE_INFINITY },
    },
  });

  return function QueryWrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}
