import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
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
import { HttpError } from '../../data/http';
import type { TripStatus } from '../../domain/trips';
import {
  formatItineraryDate,
  formatItineraryTimeRange,
  formatTripDateRange,
} from './tripDates';
import { savedTripKeys } from './savedTripQueries';
import { tripKeys } from './tripQueries';
import { useTripAvailability } from './useTripAvailability';

type Props = {
  tripId: string;
  onSelectItineraryItem: (itemId: string) => void;
  repository?: TripsRepository;
  savedTripsStore?: SavedTripsStore;
};

const statusLabels: Record<TripStatus, string> = {
  upcoming: 'Upcoming',
  inProgress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function TripDetailsScreen({
  tripId,
  onSelectItineraryItem,
  repository = tripsRepository,
  savedTripsStore = appSavedTripsStore,
}: Props) {
  const queryClient = useQueryClient();
  const availability = useTripAvailability(repository, savedTripsStore, tripId);
  const trip = availability.trip;
  const offlineMutation = useMutation({
    mutationFn: async () => {
      if (!trip) {
        return null;
      }

      if (availability.savedRecord) {
        await savedTripsStore.remove(trip.id);
        return null;
      }

      return savedTripsStore.save(trip);
    },
    onSuccess: savedRecord => {
      queryClient.setQueryData(savedTripKeys.detail(tripId), savedRecord);
      queryClient.invalidateQueries({ queryKey: savedTripKeys.list() });
    },
  });

  if (availability.isPending) {
    return <DetailMessage loading message="Loading trip…" />;
  }

  if (!trip) {
    const missing =
      availability.remoteError instanceof HttpError &&
      availability.remoteError.status === 404;
    return (
      <DetailMessage
        message={missing ? 'Trip not found.' : 'We couldn’t load this trip.'}
        detail={
          missing
            ? 'It may have been removed or the link may be out of date.'
            : 'Check your connection and try again.'
        }
        actionLabel={missing ? undefined : 'Try again'}
        onAction={
          missing
            ? undefined
            : () =>
                queryClient.invalidateQueries({
                  queryKey: tripKeys.detail(tripId),
                })
        }
      />
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.destinationRow}>
          <View style={styles.destinationMark}>
            <Text style={styles.destinationCode}>
              {trip.destination.countryCode}
            </Text>
          </View>
          <View style={styles.status}>
            <Text style={styles.statusText}>{statusLabels[trip.status]}</Text>
          </View>
        </View>

        <Text accessibilityRole="header" style={styles.title}>
          {trip.title}
        </Text>
        <Text style={styles.destination}>
          {trip.destination.city}, {trip.destination.country}
        </Text>
        <Text style={styles.dates}>
          {formatTripDateRange(trip.startDate, trip.endDate)}
        </Text>
        {availability.isShowingSavedCopy ? (
          <View accessibilityRole="alert" style={styles.savedCopyNotice}>
            <Text style={styles.savedCopyNoticeText}>
              Showing the saved offline copy. It couldn’t be refreshed.
            </Text>
          </View>
        ) : availability.savedRecord ? (
          <View accessibilityLiveRegion="polite" style={styles.savedNotice}>
            <Text style={styles.savedNoticeText}>Available offline</Text>
          </View>
        ) : null}
        <Pressable
          accessibilityLabel={
            availability.savedRecord
              ? 'Remove offline copy'
              : 'Save trip for offline use'
          }
          accessibilityRole="button"
          accessibilityState={{
            busy: offlineMutation.isPending,
            disabled: offlineMutation.isPending,
          }}
          disabled={offlineMutation.isPending}
          onPress={() => offlineMutation.mutate()}
          style={[
            styles.offlineAction,
            availability.savedRecord ? styles.removeOfflineAction : undefined,
          ]}
        >
          <Text
            style={[
              styles.offlineActionText,
              availability.savedRecord
                ? styles.removeOfflineActionText
                : undefined,
            ]}
          >
            {offlineMutation.isPending
              ? 'Updating…'
              : availability.savedRecord
              ? 'Remove offline copy'
              : 'Save offline'}
          </Text>
        </Pressable>
        {offlineMutation.isError ? (
          <Text accessibilityRole="alert" style={styles.offlineActionError}>
            Couldn’t update the offline copy. Try again.
          </Text>
        ) : null}
        <Text style={styles.overview}>{trip.overview}</Text>

        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Itinerary
        </Text>
        {trip.itinerary.map(item => (
          <Pressable
            accessibilityLabel={`${item.title}, ${formatItineraryTimeRange(
              item.startAt,
              item.endAt,
            )}, ${formatItineraryDate(item.startAt)}, ${item.location}`}
            accessibilityHint="Opens itinerary details"
            accessibilityRole="button"
            key={item.id}
            onPress={() => onSelectItineraryItem(item.id)}
            style={({ pressed }) => [
              styles.itineraryItem,
              pressed ? styles.pressedItem : undefined,
            ]}
          >
            <Text style={styles.itemDate}>
              {formatItineraryDate(item.startAt)}
            </Text>
            <View style={styles.itemContent}>
              <Text style={styles.itemTime}>
                {formatItineraryTimeRange(item.startAt, item.endAt)}
              </Text>
              <View style={styles.itemBody}>
                <Text style={styles.itemTitle}>{item.title}</Text>
                <Text style={styles.itemLocation}>{item.location}</Text>
              </View>
              <Text accessibilityElementsHidden style={styles.chevron}>
                ›
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailMessage({
  message,
  detail,
  loading = false,
  actionLabel,
  onAction,
}: {
  message: string;
  detail?: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <SafeAreaView style={styles.messageScreen}>
      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading trip"
          color={colors.accent}
          style={styles.messageSpinner}
        />
      ) : null}
      <Text accessibilityRole="header" style={styles.messageTitle}>
        {message}
      </Text>
      {detail ? <Text style={styles.messageDetail}>{detail}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={styles.primaryAction}
        >
          <Text style={styles.primaryActionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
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
  destinationRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  destinationMark: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: 12,
    minHeight: 48,
    minWidth: 48,
    padding: 10,
    justifyContent: 'center',
  },
  destinationCode: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  status: {
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  statusText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  title: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.9,
    lineHeight: 40,
    marginTop: spacing.large,
  },
  destination: {
    color: colors.mutedInk,
    fontSize: 17,
    lineHeight: 24,
    marginTop: spacing.small,
  },
  dates: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 14,
  },
  overview: {
    color: colors.mutedInk,
    fontSize: 16,
    lineHeight: 24,
    marginTop: spacing.large,
  },
  savedCopyNotice: {
    backgroundColor: colors.warningSoft,
    borderRadius: 12,
    marginTop: spacing.medium,
    padding: 12,
  },
  savedCopyNoticeText: {
    color: colors.warning,
    fontSize: 14,
    lineHeight: 20,
  },
  savedNotice: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: 999,
    marginTop: spacing.medium,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  savedNoticeText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  offlineAction: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: spacing.medium,
    minHeight: 48,
    paddingHorizontal: spacing.medium,
  },
  removeOfflineAction: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1,
  },
  offlineActionText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '800',
  },
  removeOfflineActionText: {
    color: colors.ink,
  },
  offlineActionError: {
    color: colors.danger,
    fontSize: 14,
    marginTop: 10,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginBottom: 12,
    marginTop: 36,
  },
  itineraryItem: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
    padding: spacing.medium,
  },
  pressedItem: {
    opacity: 0.72,
  },
  itemDate: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  itemContent: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  itemTime: {
    color: colors.ink,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    marginRight: 10,
    minWidth: 86,
  },
  itemBody: {
    flex: 1,
  },
  itemTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  itemLocation: {
    color: colors.mutedInk,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  chevron: {
    color: colors.mutedInk,
    fontSize: 28,
    marginLeft: 10,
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
  primaryAction: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: spacing.large,
    minHeight: 48,
    paddingHorizontal: spacing.large,
  },
  primaryActionText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '800',
  },
});
