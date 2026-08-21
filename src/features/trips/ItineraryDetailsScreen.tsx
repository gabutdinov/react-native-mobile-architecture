import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  savedTripsStore as appSavedTripsStore,
  tripsRepository,
} from '../../app/dependencies';
import { colors, spacing } from '../../app/theme';
import type { TripsRepository } from '../../data/trips/TripsRepository';
import type { SavedTripsStore } from '../../data/persistence/SavedTripsStore';
import type { ItineraryKind, TravelMode } from '../../domain/trips';
import { formatItineraryDate, formatItineraryTimeRange } from './tripDates';
import { useTripAvailability } from './useTripAvailability';

type Props = {
  tripId: string;
  itemId: string;
  repository?: TripsRepository;
  savedTripsStore?: SavedTripsStore;
};

const kindLabels: Record<ItineraryKind, string> = {
  activity: 'Activity',
  meal: 'Meal',
  stay: 'Stay',
  transport: 'Transport',
};

const travelModeLabels: Record<TravelMode, string> = {
  car: 'Car',
  flight: 'Flight',
  train: 'Train',
  transit: 'Public transport',
  walk: 'Walking',
};

export function ItineraryDetailsScreen({
  tripId,
  itemId,
  repository = tripsRepository,
  savedTripsStore = appSavedTripsStore,
}: Props) {
  const availability = useTripAvailability(repository, savedTripsStore, tripId);

  if (availability.isPending) {
    return <Message loading message="Loading itinerary…" />;
  }

  if (!availability.trip) {
    return (
      <Message
        message="We couldn’t load this itinerary."
        detail="The trip may be unavailable. Go back and try again."
      />
    );
  }

  const item = availability.trip.itinerary.find(
    candidate => candidate.id === itemId,
  );

  if (!item) {
    return (
      <Message
        message="Itinerary item not found."
        detail="It may have been removed from this trip."
      />
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>{kindLabels[item.kind]}</Text>
        <Text accessibilityRole="header" style={styles.title}>
          {item.title}
        </Text>
        <Text style={styles.tripTitle}>{availability.trip.title}</Text>

        {availability.isShowingSavedCopy ? (
          <View
            accessibilityLabel="Showing saved offline copy"
            accessibilityLiveRegion="polite"
            style={styles.offlineNotice}
          >
            <Text style={styles.offlineNoticeText}>Saved offline copy</Text>
          </View>
        ) : null}

        <View style={styles.detailsCard}>
          <DetailRow label="Date" value={formatItineraryDate(item.startAt)} />
          <DetailRow
            label="Time"
            value={formatItineraryTimeRange(item.startAt, item.endAt)}
          />
          <DetailRow label="Location" value={item.location} />
          {item.travelMode ? (
            <DetailRow
              label="Travel"
              value={travelModeLabels[item.travelMode]}
            />
          ) : null}
        </View>

        {item.notes ? (
          <View style={styles.notes}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{item.notes}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function Message({
  message,
  detail,
  loading = false,
}: {
  message: string;
  detail?: string;
  loading?: boolean;
}) {
  return (
    <SafeAreaView style={styles.messageScreen}>
      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading itinerary"
          color={colors.accent}
          style={styles.messageSpinner}
        />
      ) : null}
      <Text accessibilityRole="header" style={styles.messageTitle}>
        {message}
      </Text>
      {detail ? <Text style={styles.messageDetail}>{detail}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.canvas,
    flex: 1,
  },
  content: {
    padding: spacing.large,
    paddingBottom: 48,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.8,
    lineHeight: 40,
    marginTop: spacing.small,
  },
  tripTitle: {
    color: colors.mutedInk,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 10,
  },
  detailsCard: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: 32,
    paddingHorizontal: spacing.medium,
  },
  offlineNotice: {
    alignSelf: 'flex-start',
    backgroundColor: colors.warningSoft,
    borderRadius: 999,
    marginTop: spacing.medium,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  offlineNoticeText: {
    color: colors.warning,
    fontSize: 13,
    fontWeight: '700',
  },
  detailRow: {
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.medium,
  },
  detailLabel: {
    color: colors.mutedInk,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  detailValue: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 22,
  },
  notes: {
    backgroundColor: colors.accentSoft,
    borderRadius: 16,
    marginTop: spacing.medium,
    padding: spacing.medium,
  },
  notesLabel: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: spacing.small,
  },
  notesText: {
    color: colors.ink,
    fontSize: 16,
    lineHeight: 24,
  },
  messageScreen: {
    alignItems: 'center',
    backgroundColor: colors.canvas,
    flex: 1,
    justifyContent: 'center',
    padding: spacing.large,
  },
  messageSpinner: {
    marginBottom: spacing.medium,
  },
  messageTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  messageDetail: {
    color: colors.mutedInk,
    fontSize: 15,
    lineHeight: 22,
    marginTop: spacing.small,
    textAlign: 'center',
  },
});
