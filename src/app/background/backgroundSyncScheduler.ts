import type { EventSubscription } from 'react-native';
import NativeBackgroundSyncScheduler, {
  type BackgroundSyncRequest,
} from '../../../specs/NativeBackgroundSyncScheduler';
import { developmentOptions } from '../developmentOptions';

export type BackgroundSyncScheduler = {
  isAvailable(): Promise<boolean>;
  schedule(): Promise<void>;
  cancel(): Promise<void>;
  getPendingRequest(): Promise<BackgroundSyncRequest | null>;
  complete(requestId: string, succeeded: boolean): void;
  onSyncRequested(
    listener: (request: BackgroundSyncRequest) => void,
  ): EventSubscription;
  onSyncExpired(
    listener: (request: BackgroundSyncRequest) => void,
  ): EventSubscription;
};

const noSubscription: EventSubscription = {
  remove() {},
};

export const backgroundSyncScheduler: BackgroundSyncScheduler = {
  isAvailable: () =>
    __DEV__ && developmentOptions.backgroundSchedulingUnavailable
      ? Promise.resolve(false)
      : NativeBackgroundSyncScheduler?.isAvailable() ?? Promise.resolve(false),
  schedule: () =>
    NativeBackgroundSyncScheduler?.schedule() ?? Promise.resolve(),
  cancel: () => NativeBackgroundSyncScheduler?.cancel() ?? Promise.resolve(),
  getPendingRequest: () =>
    NativeBackgroundSyncScheduler?.getPendingRequest() ?? Promise.resolve(null),
  complete: (requestId, succeeded) =>
    NativeBackgroundSyncScheduler?.complete(requestId, succeeded),
  onSyncRequested: listener =>
    NativeBackgroundSyncScheduler?.onSyncRequested(listener) ?? noSubscription,
  onSyncExpired: listener =>
    NativeBackgroundSyncScheduler?.onSyncExpired(listener) ?? noSubscription,
};
