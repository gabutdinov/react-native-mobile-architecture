const dateFormatter = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const itineraryDateFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

export function formatTripDateRange(
  startDate: string,
  endDate: string,
): string {
  return `${dateFormatter.format(new Date(startDate))} – ${dateFormatter.format(
    new Date(endDate),
  )}`;
}

export function formatItineraryDate(startAt: string): string {
  return itineraryDateFormatter.format(new Date(startAt));
}

export function formatItineraryTimeRange(
  startAt: string,
  endAt?: string,
): string {
  const start = timeFormatter.format(new Date(startAt));
  return endAt ? `${start} – ${timeFormatter.format(new Date(endAt))}` : start;
}
