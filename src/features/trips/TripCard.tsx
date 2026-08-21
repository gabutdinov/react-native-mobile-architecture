import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../../app/theme';
import type { TripStatus, TripSummary } from '../../domain/trips';
import { formatTripDateRange } from './tripDates';

type Props = {
  trip: TripSummary;
  onPress?: () => void;
};

const statusLabels: Record<TripStatus, string> = {
  upcoming: 'Upcoming',
  inProgress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function TripCard({ trip, onPress }: Props) {
  const isCancelled = trip.status === 'cancelled';
  const dates = formatTripDateRange(trip.startDate, trip.endDate);

  return (
    <Pressable
      accessible
      accessibilityHint={onPress ? 'Opens trip details' : undefined}
      accessibilityLabel={`${trip.title}, ${trip.destination.city}, ${trip.destination.country}, ${dates}, ${statusLabels[trip.status]}`}
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        pressed && onPress ? styles.pressedCard : undefined,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.destinationMark}>
          <Text style={styles.destinationCode}>
            {trip.destination.countryCode}
          </Text>
        </View>
        <View
          style={[
            styles.status,
            isCancelled ? styles.cancelledStatus : styles.activeStatus,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              isCancelled
                ? styles.cancelledStatusText
                : styles.activeStatusText,
            ]}
          >
            {statusLabels[trip.status]}
          </Text>
        </View>
      </View>
      <Text style={styles.title}>{trip.title}</Text>
      <Text style={styles.destination}>
        {trip.destination.city}, {trip.destination.country}
      </Text>
      <Text style={styles.dates}>
        {dates}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
    padding: spacing.medium,
  },
  pressedCard: {
    opacity: 0.72,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  destinationMark: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: 10,
    minHeight: 40,
    minWidth: 40,
    padding: 8,
    justifyContent: 'center',
  },
  destinationCode: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  status: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  activeStatus: {
    backgroundColor: colors.accentSoft,
  },
  cancelledStatus: {
    backgroundColor: colors.dangerSoft,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  activeStatusText: {
    color: colors.accent,
  },
  cancelledStatusText: {
    color: colors.danger,
  },
  title: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
    lineHeight: 25,
  },
  destination: {
    color: colors.mutedInk,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 5,
  },
  dates: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 19,
    marginTop: 12,
  },
});
