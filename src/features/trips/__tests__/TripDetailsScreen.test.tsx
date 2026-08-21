import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import React, { type ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  createDemoTripsClient,
  type DemoTripsOptions,
} from '../../../data/trips/demoTripsClient';
import { SavedTripsStore } from '../../../data/persistence/SavedTripsStore';
import { TripsRepository } from '../../../data/trips/TripsRepository';
import { ItineraryDetailsScreen } from '../ItineraryDetailsScreen';
import { TripDetailsScreen } from '../TripDetailsScreen';

const referenceDate = new Date('2026-08-20T12:00:00.000Z');
const testClients: QueryClient[] = [];

afterEach(() => {
  testClients.splice(0).forEach(client => client.clear());
});

describe('trip details', () => {
  test('loads a trip independently and selects an itinerary item by ID', async () => {
    const onSelectItineraryItem = jest.fn();
    const savedTripsStore = createSavedTripsStore();
    await renderWithQuery(
      <TripDetailsScreen
        tripId="lisbon-autumn-light"
        repository={createRepository({ latencyMs: 20 })}
        savedTripsStore={savedTripsStore}
        onSelectItineraryItem={onSelectItineraryItem}
      />,
    );

    expect(screen.getByText('Loading trip…')).toBeOnTheScreen();
    await settleUi();

    expect(screen.getByText('Lisbon in the autumn light')).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Five days split between tiled streets, small galleries and the western edge of the city.',
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(
      screen.getByRole('button', { name: /Walk from Alfama to Graça/ }),
    );
    expect(onSelectItineraryItem).toHaveBeenCalledWith(
      'lisbon-autumn-light-highlight',
    );
  });

  test('shows an explicit missing-trip state', async () => {
    const savedTripsStore = createSavedTripsStore();
    await renderWithQuery(
      <TripDetailsScreen
        tripId="does-not-exist"
        repository={createRepository({ scenario: 'missingTrip' })}
        savedTripsStore={savedTripsStore}
        onSelectItineraryItem={jest.fn()}
      />,
    );
    await settleUi();

    expect(screen.getByText('Trip not found.')).toBeOnTheScreen();
    expect(screen.queryByText('Try again')).not.toBeOnTheScreen();
  });

  test('resolves itinerary details from trip and item IDs', async () => {
    const savedTripsStore = createSavedTripsStore();
    await renderWithQuery(
      <ItineraryDetailsScreen
        tripId="lisbon-autumn-light"
        itemId="lisbon-autumn-light-highlight"
        repository={createRepository()}
        savedTripsStore={savedTripsStore}
      />,
    );
    await settleUi();

    expect(screen.getByText('Walk from Alfama to Graça')).toBeOnTheScreen();
    expect(screen.getByText('Miradouro de Santa Luzia')).toBeOnTheScreen();
    expect(
      screen.getByText('Start early before the lanes become busy.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Walking')).toBeOnTheScreen();
  });

  test('handles an itinerary ID that is no longer in the trip', async () => {
    const savedTripsStore = createSavedTripsStore();
    await renderWithQuery(
      <ItineraryDetailsScreen
        tripId="lisbon-autumn-light"
        itemId="removed-item"
        repository={createRepository()}
        savedTripsStore={savedTripsStore}
      />,
    );
    await settleUi();

    expect(screen.getByText('Itinerary item not found.')).toBeOnTheScreen();
  });

  test('saves and removes the full trip for offline access', async () => {
    const savedTripsStore = createSavedTripsStore();
    const save = jest.spyOn(savedTripsStore, 'save');
    await renderWithQuery(
      <TripDetailsScreen
        tripId="lisbon-autumn-light"
        repository={createRepository()}
        savedTripsStore={savedTripsStore}
        onSelectItineraryItem={jest.fn()}
      />,
    );
    await settleUi();

    await fireEvent.press(
      screen.getByRole('button', { name: 'Save trip for offline use' }),
    );
    await settleUi();

    expect(screen.getByText('Available offline')).toBeOnTheScreen();
    expect(save).toHaveBeenCalledTimes(1);
    expect((await savedTripsStore.get('lisbon-autumn-light'))?.trip).toEqual(
      expect.objectContaining({
        title: 'Lisbon in the autumn light',
        itinerary: expect.arrayContaining([
          expect.objectContaining({ title: 'Walk from Alfama to Graça' }),
        ]),
      }),
    );

    await fireEvent.press(
      screen.getByRole('button', { name: 'Remove offline copy' }),
    );
    await settleUi();

    expect(await savedTripsStore.get('lisbon-autumn-light')).toBeUndefined();
    expect(screen.getByText('Save offline')).toBeOnTheScreen();
  });

  test('keeps a saved copy visible when the network is unavailable', async () => {
    const savedTripsStore = createSavedTripsStore();
    const trip = await createRepository().getTrip('lisbon-autumn-light');
    await savedTripsStore.save(trip);

    await renderWithQuery(
      <TripDetailsScreen
        tripId={trip.id}
        repository={createRepository({ scenario: 'offline' })}
        savedTripsStore={savedTripsStore}
        onSelectItineraryItem={jest.fn()}
      />,
    );
    await settleUi();

    expect(screen.getByText(trip.title)).toBeOnTheScreen();
    expect(
      screen.getByText(
        'Showing the saved offline copy. It couldn’t be refreshed.',
      ),
    ).toBeOnTheScreen();
    expect((await savedTripsStore.get(trip.id))?.trip).toEqual(trip);
  });

  test('replaces a stale saved copy after a successful remote refresh', async () => {
    const savedTripsStore = createSavedTripsStore();
    const trip = await createRepository().getTrip('lisbon-autumn-light');
    await savedTripsStore.save({ ...trip, title: 'Old saved title' });

    await renderWithQuery(
      <TripDetailsScreen
        tripId={trip.id}
        repository={createRepository()}
        savedTripsStore={savedTripsStore}
        onSelectItineraryItem={jest.fn()}
      />,
    );
    await settleUi();

    expect(screen.getByText(trip.title)).toBeOnTheScreen();
    expect((await savedTripsStore.get(trip.id))?.trip.title).toBe(trip.title);
  });
});

async function renderWithQuery(element: ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      mutations: { gcTime: Number.POSITIVE_INFINITY },
    },
  });
  testClients.push(queryClient);

  return render(
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>{element}</SafeAreaProvider>
    </QueryClientProvider>,
  );
}

function createRepository(options: DemoTripsOptions = {}) {
  return new TripsRepository(
    createDemoTripsClient({ referenceDate, latencyMs: 0, ...options }),
  );
}

async function settleUi() {
  await act(async () => {
    await new Promise<void>(resolve => setTimeout(resolve, 50));
  });
}

let storeSequence = 0;

function createSavedTripsStore() {
  storeSequence += 1;
  return new SavedTripsStore(
    createAsyncStorage(`detail-test-${storeSequence}`),
  );
}
