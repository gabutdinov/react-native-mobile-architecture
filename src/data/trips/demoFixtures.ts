import type { ItineraryItemDTO, TripDTO, TripSummaryDTO } from './tripDto';

type TripSeed = {
  id: string;
  title: string;
  city: string;
  country: string;
  countryCode: string;
  startsInDays: number;
  durationDays: number;
  status: TripDTO['status'];
  overview: string;
  arrival: {
    title: string;
    location: string;
    mode: Exclude<ItineraryItemDTO['travel_mode'], null>;
  };
  highlight: { title: string; location: string; notes: string };
  meal: { title: string; location: string };
};

const tripSeeds: readonly TripSeed[] = [
  {
    id: 'copenhagen-work-week',
    title: 'Copenhagen work week',
    city: 'Copenhagen',
    country: 'Denmark',
    countryCode: 'DK',
    startsInDays: -1,
    durationDays: 4,
    status: 'active',
    overview:
      'A few focused workdays with room for harbour walks and an unhurried dinner.',
    arrival: {
      title: 'Metro from the airport',
      location: 'Copenhagen Airport',
      mode: 'public_transit',
    },
    highlight: {
      title: 'Designmuseum Danmark',
      location: 'Bredgade 68',
      notes: 'The furniture galleries close before the rest of the museum.',
    },
    meal: { title: 'Dinner at Barr', location: 'Strandgade 93' },
  },
  {
    id: 'lisbon-autumn-light',
    title: 'Lisbon in the autumn light',
    city: 'Lisbon',
    country: 'Portugal',
    countryCode: 'PT',
    startsInDays: 12,
    durationDays: 5,
    status: 'planned',
    overview:
      'Five days split between tiled streets, small galleries and the western edge of the city.',
    arrival: {
      title: 'Metro to Baixa',
      location: 'Humberto Delgado Airport',
      mode: 'public_transit',
    },
    highlight: {
      title: 'Walk from Alfama to Graça',
      location: 'Miradouro de Santa Luzia',
      notes: 'Start early before the lanes become busy.',
    },
    meal: { title: 'Dinner in Cais do Sodré', location: 'Rua dos Remolares' },
  },
  {
    id: 'edinburgh-festival-weekend',
    title: 'Edinburgh festival weekend',
    city: 'Edinburgh',
    country: 'United Kingdom',
    countryCode: 'GB',
    startsInDays: 38,
    durationDays: 3,
    status: 'planned',
    overview:
      'A compact weekend of theatre, bookshops and walks between the Old and New Towns.',
    arrival: {
      title: 'Train to Waverley',
      location: 'Edinburgh Waverley',
      mode: 'rail',
    },
    highlight: {
      title: 'Matinee at the Traverse',
      location: 'Traverse Theatre',
      notes:
        'Collect the tickets at least twenty minutes before the performance.',
    },
    meal: { title: 'Supper in Stockbridge', location: 'St Stephen Street' },
  },
  {
    id: 'rome-early-winter',
    title: 'Rome in early winter',
    city: 'Rome',
    country: 'Italy',
    countryCode: 'IT',
    startsInDays: 84,
    durationDays: 4,
    status: 'planned',
    overview:
      'Cool-weather walks through familiar streets, with one museum and one long lunch each day.',
    arrival: {
      title: 'Leonardo Express to Termini',
      location: 'Fiumicino Airport',
      mode: 'rail',
    },
    highlight: {
      title: 'Galleria Borghese',
      location: 'Piazzale Scipione Borghese',
      notes: 'Timed entry is already booked.',
    },
    meal: { title: 'Lunch in Testaccio', location: 'Via Marmorata' },
  },
  {
    id: 'berlin-design-weekend',
    title: 'Berlin design weekend',
    city: 'Berlin',
    country: 'Germany',
    countryCode: 'DE',
    startsInDays: -24,
    durationDays: 3,
    status: 'completed',
    overview:
      'Architecture, neighbourhood walks and a quiet Sunday morning beside the canal.',
    arrival: {
      title: 'Train to Hauptbahnhof',
      location: 'Berlin Hauptbahnhof',
      mode: 'rail',
    },
    highlight: {
      title: 'Bauhaus Archive temporary gallery',
      location: 'Knesebeckstraße 1',
      notes: 'Allow time for the bookshop downstairs.',
    },
    meal: { title: 'Dinner in Kreuzberg', location: 'Graefestraße' },
  },
  {
    id: 'barcelona-long-weekend',
    title: 'Barcelona long weekend',
    city: 'Barcelona',
    country: 'Spain',
    countryCode: 'ES',
    startsInDays: -55,
    durationDays: 4,
    status: 'completed',
    overview:
      'A coastal long weekend organised around modernist buildings and late dinners.',
    arrival: {
      title: 'Aerobús to Plaça Catalunya',
      location: 'Barcelona–El Prat Airport',
      mode: 'public_transit',
    },
    highlight: {
      title: 'Morning at Fundació Miró',
      location: 'Parc de Montjuïc',
      notes: 'Use the funicular from Paral·lel.',
    },
    meal: { title: 'Dinner in Gràcia', location: 'Carrer de Verdi' },
  },
  {
    id: 'amsterdam-museum-days',
    title: 'Amsterdam museum days',
    city: 'Amsterdam',
    country: 'Netherlands',
    countryCode: 'NL',
    startsInDays: -92,
    durationDays: 3,
    status: 'completed',
    overview:
      'Two major exhibitions, canal-side walks and enough time left unscheduled for small discoveries.',
    arrival: {
      title: 'Train to Centraal',
      location: 'Schiphol Airport',
      mode: 'rail',
    },
    highlight: {
      title: 'Rijksmuseum morning entry',
      location: 'Museumstraat 1',
      notes: 'Enter through the arcade and start on the second floor.',
    },
    meal: { title: 'Dinner in De Pijp', location: 'Albert Cuypstraat' },
  },
  {
    id: 'prague-by-rail',
    title: 'Prague by rail',
    city: 'Prague',
    country: 'Czechia',
    countryCode: 'CZ',
    startsInDays: -135,
    durationDays: 4,
    status: 'completed',
    overview:
      'A rail-first city break with early walks, a chamber concert and no airport transfers.',
    arrival: {
      title: 'Arrive at Praha hlavní nádraží',
      location: 'Praha hlavní nádraží',
      mode: 'rail',
    },
    highlight: {
      title: 'Old Town before breakfast',
      location: 'Staroměstské náměstí',
      notes: 'Cross Charles Bridge before eight for the quietest route.',
    },
    meal: { title: 'Lunch in Karlín', location: 'Křižíkova' },
  },
  {
    id: 'porto-riverside-break',
    title: 'Porto riverside break',
    city: 'Porto',
    country: 'Portugal',
    countryCode: 'PT',
    startsInDays: -180,
    durationDays: 3,
    status: 'cancelled',
    overview:
      'A short riverside break that was cancelled when the outbound service was disrupted.',
    arrival: {
      title: 'Metro to Trindade',
      location: 'Francisco Sá Carneiro Airport',
      mode: 'public_transit',
    },
    highlight: {
      title: 'Walk across Dom Luís I Bridge',
      location: 'Ribeira',
      notes: 'Use the upper deck for the view toward the old town.',
    },
    meal: { title: 'Lunch near Bolhão', location: 'Rua Formosa' },
  },
  {
    id: 'oslo-summer-light',
    title: 'Oslo summer light',
    city: 'Oslo',
    country: 'Norway',
    countryCode: 'NO',
    startsInDays: -230,
    durationDays: 4,
    status: 'completed',
    overview:
      'Long evenings by the fjord, a ferry between museums and a day in the forest above the city.',
    arrival: {
      title: 'Flytoget to Oslo S',
      location: 'Oslo Airport',
      mode: 'rail',
    },
    highlight: {
      title: 'Ferry to Bygdøy',
      location: 'Rådhusbrygge 3',
      notes: 'Sit outside on the right for the harbour view.',
    },
    meal: { title: 'Dinner in Grünerløkka', location: 'Thorvald Meyers gate' },
  },
  {
    id: 'vienna-coffee-and-music',
    title: 'Vienna coffee and music',
    city: 'Vienna',
    country: 'Austria',
    countryCode: 'AT',
    startsInDays: -310,
    durationDays: 4,
    status: 'completed',
    overview:
      'A winter visit paced around coffee houses, the Secession and an evening concert.',
    arrival: {
      title: 'Railjet to Wien Mitte',
      location: 'Vienna International Airport',
      mode: 'rail',
    },
    highlight: {
      title: 'Vienna Secession',
      location: 'Friedrichstraße 12',
      notes: 'The Beethoven Frieze is on the lower level.',
    },
    meal: { title: 'Coffee and cake', location: 'Dorotheergasse' },
  },
  {
    id: 'paris-food-weekend',
    title: 'Paris food weekend',
    city: 'Paris',
    country: 'France',
    countryCode: 'FR',
    startsInDays: -370,
    durationDays: 3,
    status: 'completed',
    overview:
      'A market-led weekend through the 11th and 12th arrondissements with one gallery stop.',
    arrival: {
      title: 'RER B into Paris',
      location: 'Charles de Gaulle Airport',
      mode: 'rail',
    },
    highlight: {
      title: 'Marché d’Aligre',
      location: 'Place d’Aligre',
      notes: 'The outdoor stalls are liveliest before noon.',
    },
    meal: {
      title: 'Lunch near Canal Saint-Martin',
      location: 'Rue des Récollets',
    },
  },
];

export function createDemoTripFixtures(
  referenceDate: Date,
): readonly TripDTO[] {
  const reference = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );

  return tripSeeds.map(seed => {
    const start = addDays(reference, seed.startsInDays);
    const end = addDays(start, seed.durationDays - 1, 23, 59);

    return {
      id: seed.id,
      title: seed.title,
      destination: {
        city: seed.city,
        country: seed.country,
        country_code: seed.countryCode,
      },
      start_date: new Date(start).toISOString(),
      end_date: new Date(end).toISOString(),
      status: seed.status,
      overview: seed.overview,
      itinerary: createItinerary(seed, start),
    };
  });
}

export function toTripSummaryDto(trip: TripDTO): TripSummaryDTO {
  return {
    id: trip.id,
    title: trip.title,
    destination: trip.destination,
    start_date: trip.start_date,
    end_date: trip.end_date,
    status: trip.status,
  };
}

function createItinerary(seed: TripSeed, start: number): ItineraryItemDTO[] {
  return [
    {
      id: `${seed.id}-arrival`,
      kind: 'transport',
      title: seed.arrival.title,
      start_at: new Date(addHours(start, 10)).toISOString(),
      end_at: new Date(addHours(start, 11.5)).toISOString(),
      location: seed.arrival.location,
      notes: null,
      travel_mode: seed.arrival.mode,
    },
    {
      id: `${seed.id}-highlight`,
      kind: 'activity',
      title: seed.highlight.title,
      start_at: new Date(addHours(start, 15)).toISOString(),
      end_at: new Date(addHours(start, 17)).toISOString(),
      location: seed.highlight.location,
      notes: seed.highlight.notes,
      travel_mode: 'walk',
    },
    {
      id: `${seed.id}-meal`,
      kind: 'meal',
      title: seed.meal.title,
      start_at: new Date(addHours(addDays(start, 1), 19)).toISOString(),
      end_at: null,
      location: seed.meal.location,
      notes: null,
      travel_mode: null,
    },
  ];
}

function addDays(
  timestamp: number,
  days: number,
  hour = 0,
  minute = 0,
): number {
  return timestamp + ((days * 24 + hour) * 60 + minute) * 60 * 1000;
}

function addHours(timestamp: number, hours: number): number {
  return timestamp + hours * 60 * 60 * 1000;
}
