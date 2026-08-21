import type { DemoScenario } from '../data/trips/demoTripsClient';

export const developmentOptions = {
  trips: {
    latencyMs: 450,
    scenario: 'normal' as DemoScenario,
  },
  backgroundSchedulingUnavailable: false,
};
