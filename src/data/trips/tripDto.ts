import type {
  ItineraryItem,
  ItineraryKind,
  TravelMode,
  Trip,
  TripPage,
  TripStatus,
  TripSummary,
} from '../../domain/trips';

export type DestinationDTO = {
  city: string;
  country: string;
  country_code: string;
};

export type ItineraryItemDTO = {
  id: string;
  kind: 'transport' | 'stay' | 'activity' | 'meal';
  title: string;
  start_at: string;
  end_at: string | null;
  location: string;
  notes: string | null;
  travel_mode: 'walk' | 'public_transit' | 'rail' | 'air' | 'car' | null;
};

export type TripSummaryDTO = {
  id: string;
  title: string;
  destination: DestinationDTO;
  start_date: string;
  end_date: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
};

export type TripDTO = TripSummaryDTO & {
  overview: string;
  itinerary: ItineraryItemDTO[];
};

export type TripPageDTO = {
  items: TripSummaryDTO[];
  next_cursor: string | null;
};

const tripStatuses: Record<TripSummaryDTO['status'], TripStatus> = {
  planned: 'upcoming',
  active: 'inProgress',
  completed: 'completed',
  cancelled: 'cancelled',
};

const itineraryKinds: Record<ItineraryItemDTO['kind'], ItineraryKind> = {
  transport: 'transport',
  stay: 'stay',
  activity: 'activity',
  meal: 'meal',
};

const travelModes: Record<
  Exclude<ItineraryItemDTO['travel_mode'], null>,
  TravelMode
> = {
  walk: 'walk',
  public_transit: 'transit',
  rail: 'train',
  air: 'flight',
  car: 'car',
};

const storedTripStatuses: Record<TripStatus, TripSummaryDTO['status']> = {
  upcoming: 'planned',
  inProgress: 'active',
  completed: 'completed',
  cancelled: 'cancelled',
};

const storedTravelModes: Record<TravelMode, ItineraryItemDTO['travel_mode']> = {
  walk: 'walk',
  transit: 'public_transit',
  train: 'rail',
  flight: 'air',
  car: 'car',
};

export function mapTripSummaryDto(payload: unknown): TripSummary {
  return mapTripSummaryRecord(readRecord(payload, 'trip'));
}

export function mapTripDto(payload: unknown): Trip {
  const record = readRecord(payload, 'trip');
  const itinerary = record.itinerary;

  if (!Array.isArray(itinerary)) {
    throw invalid('trip.itinerary must be an array');
  }

  return {
    ...mapTripSummaryRecord(record),
    overview: readString(record, 'overview'),
    itinerary: itinerary.map((item, index) =>
      mapItineraryItem(item, `trip.itinerary[${index}]`),
    ),
  };
}

export function mapTripPageDto(payload: unknown): TripPage {
  const record = readRecord(payload, 'trip page');
  const items = record.items;

  if (!Array.isArray(items)) {
    throw invalid('trip page.items must be an array');
  }

  const nextCursor = readNullableString(record, 'next_cursor');

  return {
    items: items.map((item, index) =>
      mapTripSummaryRecord(readRecord(item, `trip page.items[${index}]`)),
    ),
    ...(nextCursor ? { nextCursor } : {}),
  };
}

export function toTripDto(trip: Trip): TripDTO {
  return {
    id: trip.id,
    title: trip.title,
    destination: {
      city: trip.destination.city,
      country: trip.destination.country,
      country_code: trip.destination.countryCode,
    },
    start_date: trip.startDate,
    end_date: trip.endDate,
    status: storedTripStatuses[trip.status],
    overview: trip.overview,
    itinerary: trip.itinerary.map(item => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      start_at: item.startAt,
      end_at: item.endAt ?? null,
      location: item.location,
      notes: item.notes ?? null,
      travel_mode: item.travelMode ? storedTravelModes[item.travelMode] : null,
    })),
  };
}

function mapTripSummaryRecord(record: Record<string, unknown>): TripSummary {
  const destination = readRecord(record.destination, 'trip.destination');
  const countryCode = readString(destination, 'country_code').toUpperCase();

  if (!/^[A-Z]{2}$/.test(countryCode)) {
    throw invalid('trip.destination.country_code must be a two-letter code');
  }

  return {
    id: readString(record, 'id'),
    title: readString(record, 'title'),
    destination: {
      city: readString(destination, 'city'),
      country: readString(destination, 'country'),
      countryCode,
    },
    startDate: readIsoDate(record, 'start_date'),
    endDate: readIsoDate(record, 'end_date'),
    status: readMappedValue(record, 'status', tripStatuses),
  };
}

function mapItineraryItem(payload: unknown, label: string): ItineraryItem {
  const record = readRecord(payload, label);
  const endAt = readNullableIsoDate(record, 'end_at');
  const notes = readNullableString(record, 'notes');
  const mode = readNullableMappedValue(record, 'travel_mode', travelModes);

  return {
    id: readString(record, 'id'),
    kind: readMappedValue(record, 'kind', itineraryKinds),
    title: readString(record, 'title'),
    startAt: readIsoDate(record, 'start_at'),
    ...(endAt ? { endAt } : {}),
    location: readString(record, 'location'),
    ...(notes ? { notes } : {}),
    ...(mode ? { travelMode: mode } : {}),
  };
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalid(`${label} must be an object`);
  }

  return value as Record<string, unknown>;
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw invalid(`${key} must be a non-empty string`);
  }

  return value;
}

function readNullableString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];

  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw invalid(`${key} must be a string or null`);
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readIsoDate(record: Record<string, unknown>, key: string): string {
  const value = readString(record, key);

  if (Number.isNaN(Date.parse(value))) {
    throw invalid(`${key} must be an ISO date`);
  }

  return value;
}

function readNullableIsoDate(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = readNullableString(record, key);

  if (value && Number.isNaN(Date.parse(value))) {
    throw invalid(`${key} must be an ISO date or null`);
  }

  return value;
}

function readMappedValue<T>(
  record: Record<string, unknown>,
  key: string,
  values: Readonly<Record<string, T>>,
): T {
  const value = readString(record, key);
  const mapped = values[value];

  if (mapped === undefined) {
    throw invalid(`${key} contains an unsupported value`);
  }

  return mapped;
}

function readNullableMappedValue<T>(
  record: Record<string, unknown>,
  key: string,
  values: Readonly<Record<string, T>>,
): T | undefined {
  const value = readNullableString(record, key);

  if (value === undefined) {
    return undefined;
  }

  const mapped = values[value];

  if (mapped === undefined) {
    throw invalid(`${key} contains an unsupported value`);
  }

  return mapped;
}

function invalid(reason: string): Error {
  return new Error(`Invalid trip payload: ${reason}`);
}
