import { getPathFromState, getStateFromPath } from '@react-navigation/native';
import {
  appLinking,
  navigationPathConfig,
  type RootStackParamList,
} from '../AppNavigator';

test('maps a trip URL path to a typed detail route', () => {
  expect(
    getStateFromPath('trips/lisbon-autumn-light', navigationPathConfig),
  ).toEqual({
    routes: [
      {
        name: 'TripDetails',
        params: { tripId: 'lisbon-autumn-light' },
        path: 'trips/lisbon-autumn-light',
      },
    ],
  });
  expect(appLinking.prefixes).toContain('tripdeck://');
});

test('maps itinerary links with only stable IDs in route params', () => {
  const state = getStateFromPath(
    'trips/lisbon-autumn-light/itinerary/lisbon-autumn-light-highlight',
    navigationPathConfig,
  );

  expect(state?.routes[0]).toEqual(
    expect.objectContaining({
      name: 'ItineraryDetails',
      params: {
        tripId: 'lisbon-autumn-light',
        itemId: 'lisbon-autumn-light-highlight',
      },
    }),
  );
});

test('serializes detail state back to the canonical path', () => {
  const state: {
    routes: Array<{
      name: keyof RootStackParamList;
      params: { tripId: string };
    }>;
  } = {
    routes: [
      {
        name: 'TripDetails',
        params: { tripId: 'berlin-design-weekend' },
      },
    ],
  };

  expect(getPathFromState(state, navigationPathConfig)).toBe(
    '/trips/berlin-design-weekend',
  );
});

test('does not turn an unrelated malformed path into a trip route', () => {
  expect(getStateFromPath('not-a-trip', navigationPathConfig)).toBeUndefined();
});
