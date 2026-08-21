import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import { SavedTripsStore } from '../data/persistence/SavedTripsStore';
import { createDemoTripsClient } from '../data/trips/demoTripsClient';
import { TripsRepository } from '../data/trips/TripsRepository';
import { TripSyncService } from './background/TripSyncService';
import { developmentOptions } from './developmentOptions';
import { createAppQueryClient } from './queryClient';

export const queryClient = createAppQueryClient();

export const savedTripsStore = new SavedTripsStore(
  createAsyncStorage('tripdeck'),
);

export const tripsRepository = new TripsRepository(
  createDemoTripsClient(
    __DEV__
      ? developmentOptions.trips
      : { latencyMs: 250, scenario: 'normal' },
  ),
);

export const tripSyncService = new TripSyncService(
  savedTripsStore,
  tripsRepository,
);
