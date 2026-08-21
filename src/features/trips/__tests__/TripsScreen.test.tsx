import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { JsonClient } from '../../../data/http';
import {
  createDemoTripsClient,
  type DemoTripsOptions,
} from '../../../data/trips/demoTripsClient';
import { TripsRepository } from '../../../data/trips/TripsRepository';
import { SavedTripsStore } from '../../../data/persistence/SavedTripsStore';
import { TripsScreen } from '../TripsScreen';

const referenceDate = new Date('2026-08-20T12:00:00.000Z');
const testClients: QueryClient[] = [];

afterEach(() => {
  testClients.splice(0).forEach(client => client.clear());
});

describe('TripsScreen', () => {
  test('shows a first-load state and then both trip sections', async () => {
    await renderScreen(createRepository({ latencyMs: 20 }));

    expect(screen.getByText('Loading your trips…')).toBeOnTheScreen();
    await settleUi();
    expect(screen.getByText('Lisbon in the autumn light')).toBeOnTheScreen();
    expect(screen.getByText('Berlin design weekend')).toBeOnTheScreen();
  });

  test('shows empty section states', async () => {
    await renderScreen(createRepository({ scenario: 'empty' }));
    await settleUi();

    expect(screen.getByText('No upcoming trips.')).toBeOnTheScreen();
    expect(screen.getByText('No previous trips.')).toBeOnTheScreen();
  });

  test('retries when the initial requests fail', async () => {
    const normalClient = createClient();
    let requestCount = 0;
    const recoveringClient: JsonClient = {
      async get(path, query, signal) {
        requestCount += 1;
        if (requestCount <= 2) {
          throw new TypeError('Network request failed');
        }

        return normalClient.get(path, query, signal);
      },
    };
    await renderScreen(new TripsRepository(recoveringClient));
    await settleUi();

    expect(screen.getByText('We couldn’t load your trips.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await settleUi();

    expect(screen.getByText('Lisbon in the autumn light')).toBeOnTheScreen();
  });

  test('loads the next previous-trips page', async () => {
    await renderScreen(createRepository({ pageSize: 2 }));
    await settleUi();

    await fireEvent(screen.getByTestId('previous-trips-list'), 'endReached');
    await settleUi();

    expect(screen.getByText('Amsterdam museum days')).toBeOnTheScreen();
    expect(screen.getByText('Prague by rail')).toBeOnTheScreen();
  });

  test('keeps existing pages visible when the next page fails', async () => {
    await renderScreen(
      createRepository({ pageSize: 2, scenario: 'nextPageError' }),
    );
    await settleUi();

    await fireEvent(screen.getByTestId('previous-trips-list'), 'endReached');
    await settleUi();

    expect(screen.getByText('Couldn’t load more trips.')).toBeOnTheScreen();
    expect(screen.getByText('Berlin design weekend')).toBeOnTheScreen();
  });

  test('retries a failed next page without discarding the first page', async () => {
    const normalClient = createClient({ pageSize: 2 });
    let shouldFail = true;
    const recoveringClient: JsonClient = {
      async get(path, query, signal) {
        if (path === '/trips' && query?.cursor && shouldFail) {
          shouldFail = false;
          throw new TypeError('Network request failed');
        }

        return normalClient.get(path, query, signal);
      },
    };
    await renderScreen(new TripsRepository(recoveringClient));
    await settleUi();

    await fireEvent(screen.getByTestId('previous-trips-list'), 'endReached');
    await settleUi();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    await settleUi();

    expect(screen.getByText('Berlin design weekend')).toBeOnTheScreen();
    expect(screen.getByText('Amsterdam museum days')).toBeOnTheScreen();
    expect(screen.queryByText('Couldn’t load more trips.')).not.toBeOnTheScreen();
  });

  test('keeps content visible when pull-to-refresh fails', async () => {
    await renderScreen(createRepository({ scenario: 'refreshError' }));
    await settleUi();

    await fireEvent(screen.getByTestId('previous-trips-list'), 'refresh');
    await settleUi();

    expect(
      screen.getByText('Couldn’t refresh. Showing the trips already loaded.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Lisbon in the autumn light')).toBeOnTheScreen();
  });

  test('composes search with destination and status filters', async () => {
    await renderScreen(createRepository(), 0);
    await settleUi();

    await fireEvent.changeText(
      screen.getByLabelText('Search trips'),
      'riverside',
    );
    await fireEvent.press(
      screen.getByRole('button', { name: 'Filters, 0 active' }),
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Porto' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Cancelled' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await settleUi();

    expect(screen.getByText('Porto riverside break')).toBeOnTheScreen();
    expect(
      screen.getByText('No upcoming trips match your search and filters.'),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Filters, 2 active' }),
    ).toBeOnTheScreen();
    expect(screen.queryByText('Berlin design weekend')).not.toBeOnTheScreen();
  });

  test('selects a trip by its stable ID', async () => {
    const onSelectTrip = jest.fn();
    await renderScreen(createRepository(), 350, onSelectTrip);
    await settleUi();

    await fireEvent.press(
      screen.getByRole('button', {
        name: /Lisbon in the autumn light, Lisbon, Portugal, .* Upcoming/,
      }),
    );

    expect(onSelectTrip).toHaveBeenCalledWith('lisbon-autumn-light');
  });

  test('shows saved trips on a cold launch without a connection', async () => {
    const savedTripsStore = createSavedTripsStore();
    const onlineRepository = createRepository();
    const trip = await onlineRepository.getTrip('lisbon-autumn-light');
    await savedTripsStore.save(trip);

    await renderScreen(
      createRepository({ scenario: 'offline' }),
      350,
      undefined,
      savedTripsStore,
    );
    await settleUi();

    expect(screen.getByText('Saved offline')).toBeOnTheScreen();
    expect(screen.getByText(trip.title)).toBeOnTheScreen();
    expect(
      screen.getByText('You’re offline. Saved trips are still available.'),
    ).toBeOnTheScreen();
  });
});

async function renderScreen(
  repository: TripsRepository,
  searchDebounceMs = 350,
  onSelectTrip?: (tripId: string) => void,
  savedTripsStore = createSavedTripsStore(),
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
    },
  });
  testClients.push(queryClient);

  return render(
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <TripsScreen
          onSelectTrip={onSelectTrip}
          repository={repository}
          savedTripsStore={savedTripsStore}
          searchDebounceMs={searchDebounceMs}
        />
      </SafeAreaProvider>
    </QueryClientProvider>,
  );
}

async function settleUi() {
  await act(async () => {
    await wait(100);
  });
}

function wait(delayMs: number) {
  return new Promise<void>(resolve => setTimeout(resolve, delayMs));
}

let storeSequence = 0;

function createSavedTripsStore() {
  storeSequence += 1;
  return new SavedTripsStore(createAsyncStorage(`trips-test-${storeSequence}`));
}

function createRepository(options: DemoTripsOptions = {}) {
  return new TripsRepository(createClient(options));
}

function createClient(options: DemoTripsOptions = {}) {
  return createDemoTripsClient({ referenceDate, latencyMs: 0, ...options });
}
