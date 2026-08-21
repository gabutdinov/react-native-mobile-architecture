export type TripPeriod = 'upcoming' | 'previous';

export type TripStatus = 'upcoming' | 'inProgress' | 'completed' | 'cancelled';

export type TravelMode = 'walk' | 'transit' | 'train' | 'flight' | 'car';

export type ItineraryKind = 'transport' | 'stay' | 'activity' | 'meal';

export type Destination = {
  city: string;
  country: string;
  countryCode: string;
};

export type ItineraryItem = {
  id: string;
  kind: ItineraryKind;
  title: string;
  startAt: string;
  endAt?: string;
  location: string;
  notes?: string;
  travelMode?: TravelMode;
};

export type TripSummary = {
  id: string;
  title: string;
  destination: Destination;
  startDate: string;
  endDate: string;
  status: TripStatus;
};

export type Trip = TripSummary & {
  overview: string;
  itinerary: readonly ItineraryItem[];
};

export type TripQuery = {
  period: TripPeriod;
  search: string;
  destination?: string;
  status?: TripStatus;
};

export type TripPage = {
  items: readonly TripSummary[];
  nextCursor?: string;
};
