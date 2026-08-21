import { mapTripDto, mapTripPageDto } from '../tripDto';

const tripPayload = {
  id: 'berlin-weekend',
  title: 'A long weekend in Berlin',
  destination: {
    city: 'Berlin',
    country: 'Germany',
    country_code: 'de',
  },
  start_date: '2026-09-10T00:00:00.000Z',
  end_date: '2026-09-13T23:59:59.000Z',
  status: 'planned',
  overview: 'Architecture, neighbourhood walks and a quiet Sunday morning.',
  itinerary: [
    {
      id: 'berlin-arrival',
      kind: 'transport',
      title: 'Train to Berlin Hauptbahnhof',
      start_at: '2026-09-10T09:15:00.000Z',
      end_at: '2026-09-10T11:05:00.000Z',
      location: 'Berlin Hauptbahnhof',
      notes: null,
      travel_mode: 'rail',
    },
  ],
};

describe('trip DTO mapping', () => {
  test('maps transport values and nullable fields into the app model', () => {
    expect(mapTripDto(tripPayload)).toEqual({
      id: 'berlin-weekend',
      title: 'A long weekend in Berlin',
      destination: {
        city: 'Berlin',
        country: 'Germany',
        countryCode: 'DE',
      },
      startDate: '2026-09-10T00:00:00.000Z',
      endDate: '2026-09-13T23:59:59.000Z',
      status: 'upcoming',
      overview: 'Architecture, neighbourhood walks and a quiet Sunday morning.',
      itinerary: [
        {
          id: 'berlin-arrival',
          kind: 'transport',
          title: 'Train to Berlin Hauptbahnhof',
          startAt: '2026-09-10T09:15:00.000Z',
          endAt: '2026-09-10T11:05:00.000Z',
          location: 'Berlin Hauptbahnhof',
          travelMode: 'train',
        },
      ],
    });
  });

  test('maps an absent next cursor without leaking null', () => {
    expect(mapTripPageDto({ items: [tripPayload], next_cursor: null })).toEqual(
      {
        items: [
          expect.objectContaining({
            id: 'berlin-weekend',
            status: 'upcoming',
          }),
        ],
      },
    );
  });

  test.each([
    ['unknown status', { ...tripPayload, status: 'delayed' }],
    [
      'malformed date',
      { ...tripPayload, start_date: 'next Thursday sometime' },
    ],
    [
      'invalid country code',
      {
        ...tripPayload,
        destination: { ...tripPayload.destination, country_code: 'Germany' },
      },
    ],
  ])('rejects %s at the transport boundary', (_label, payload) => {
    expect(() => mapTripDto(payload)).toThrow('Invalid trip payload');
  });
});
