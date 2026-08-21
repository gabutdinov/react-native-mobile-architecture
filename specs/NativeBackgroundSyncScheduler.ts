import type { CodegenTypes, TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export type BackgroundSyncRequest = {
  requestId: string;
};

export interface Spec extends TurboModule {
  readonly onSyncRequested: CodegenTypes.EventEmitter<BackgroundSyncRequest>;
  readonly onSyncExpired: CodegenTypes.EventEmitter<BackgroundSyncRequest>;
  isAvailable(): Promise<boolean>;
  schedule(): Promise<void>;
  cancel(): Promise<void>;
  getPendingRequest(): Promise<BackgroundSyncRequest | null>;
  complete(requestId: string, succeeded: boolean): void;
}

export default TurboModuleRegistry.get<Spec>('BackgroundSyncScheduler');
