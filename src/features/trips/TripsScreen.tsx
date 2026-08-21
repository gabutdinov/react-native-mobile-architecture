import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  savedTripsStore as appSavedTripsStore,
  tripsRepository,
} from '../../app/dependencies';
import { colors, spacing } from '../../app/theme';
import type { SavedTripsStore } from '../../data/persistence/SavedTripsStore';
import type { TripsRepository } from '../../data/trips/TripsRepository';
import type { TripStatus } from '../../domain/trips';
import { TripCard } from './TripCard';
import { savedTripsQuery } from './savedTripQueries';
import { previousTripsQuery, upcomingTripsQuery } from './tripQueries';
import { useDebouncedSearch } from './useDebouncedSearch';

type Props = {
  onSelectTrip?: (tripId: string) => void;
  repository?: TripsRepository;
  savedTripsStore?: SavedTripsStore;
  searchDebounceMs?: number;
};

type PreviousStatus = Extract<TripStatus, 'completed' | 'cancelled'>;

const destinations = [
  'Lisbon',
  'Berlin',
  'Copenhagen',
  'Rome',
  'Porto',
] as const;

export function TripsScreen({
  onSelectTrip,
  repository = tripsRepository,
  savedTripsStore = appSavedTripsStore,
  searchDebounceMs = 350,
}: Props) {
  const [searchInput, setSearchInput] = useState('');
  const [destination, setDestination] = useState<string>();
  const [previousStatus, setPreviousStatus] = useState<PreviousStatus>();
  const [filtersVisible, setFiltersVisible] = useState(false);
  const search = useDebouncedSearch(searchInput, searchDebounceMs).trim();
  const upcomingQuery = {
    period: 'upcoming',
    search,
    destination,
  } as const;
  const previousQuery = {
    period: 'previous',
    search,
    destination,
    status: previousStatus,
  } as const;
  const upcoming = useQuery(upcomingTripsQuery(repository, upcomingQuery));
  const previous = useInfiniteQuery(
    previousTripsQuery(repository, previousQuery),
  );
  const saved = useQuery(savedTripsQuery(savedTripsStore));
  const previousTrips = previous.data?.pages.flatMap(page => page.items) ?? [];
  const upcomingTrips = upcoming.data?.items ?? [];
  const savedTrips = saved.data ?? [];
  const hasAnyContent = upcomingTrips.length > 0 || previousTrips.length > 0;
  const activeFilterCount =
    (destination === undefined ? 0 : 1) +
    (previousStatus === undefined ? 0 : 1);
  const hasActiveQuery = search.length > 0 || activeFilterCount > 0;
  const isFirstLoad =
    upcoming.isPending && previous.isPending && savedTrips.length === 0;
  const isFullError =
    !hasActiveQuery &&
    !hasAnyContent &&
    savedTrips.length === 0 &&
    !saved.isPending &&
    upcoming.isError &&
    previous.isError;
  const refreshFailed =
    hasAnyContent && (upcoming.isRefetchError || previous.isRefetchError);
  const isOfflineFallback =
    savedTrips.length > 0 && upcoming.isError && previous.isError;

  async function refresh() {
    await Promise.all([upcoming.refetch(), previous.refetch()]);
  }

  function loadNextPage() {
    if (previous.hasNextPage && !previous.isFetchingNextPage) {
      previous.fetchNextPage();
    }
  }

  if (isFirstLoad && !hasActiveQuery) {
    return <ScreenMessage loading message="Loading your trips…" />;
  }

  if (isFullError) {
    return (
      <ScreenMessage
        message="We couldn’t load your trips."
        detail="Check your connection and try again."
        actionLabel="Try again"
        onAction={refresh}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <FlatList
        testID="previous-trips-list"
        data={previousTrips}
        keyExtractor={trip => trip.id}
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            onPress={onSelectTrip ? () => onSelectTrip(item.id) : undefined}
          />
        )}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadNextPage}
        onEndReachedThreshold={0.35}
        onRefresh={refresh}
        refreshing={upcoming.isRefetching || previous.isRefetching}
        ListHeaderComponent={
          <View>
            <Text accessibilityRole="header" style={styles.screenTitle}>
              Trips
            </Text>
            <Text style={styles.intro}>
              Plans for the road ahead and behind.
            </Text>

            <View style={styles.searchRow}>
              <TextInput
                accessibilityLabel="Search trips"
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
                onChangeText={setSearchInput}
                placeholder="Search trips"
                placeholderTextColor={colors.mutedInk}
                returnKeyType="search"
                style={styles.searchInput}
                value={searchInput}
              />
              <Pressable
                accessibilityLabel={`Filters, ${activeFilterCount} active`}
                accessibilityRole="button"
                accessibilityState={{ expanded: filtersVisible }}
                onPress={() => setFiltersVisible(true)}
                style={styles.filterButton}
              >
                <Text style={styles.filterButtonText}>Filters</Text>
                {activeFilterCount > 0 ? (
                  <View style={styles.filterCount}>
                    <Text style={styles.filterCountText}>
                      {activeFilterCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            {refreshFailed ? (
              <View accessibilityRole="alert" style={styles.refreshNotice}>
                <Text style={styles.refreshNoticeText}>
                  Couldn’t refresh. Showing the trips already loaded.
                </Text>
              </View>
            ) : null}

            {isOfflineFallback ? (
              <View accessibilityRole="alert" style={styles.offlineNotice}>
                <Text style={styles.offlineNoticeText}>
                  You’re offline. Saved trips are still available.
                </Text>
              </View>
            ) : null}

            {savedTrips.length > 0 ? (
              <View>
                <SectionHeading
                  title="Saved offline"
                  count={savedTrips.length}
                />
                {savedTrips.map(record => (
                  <TripCard
                    key={record.trip.id}
                    trip={record.trip}
                    onPress={
                      onSelectTrip
                        ? () => onSelectTrip(record.trip.id)
                        : undefined
                    }
                  />
                ))}
              </View>
            ) : null}

            <SectionHeading title="Coming up" count={upcomingTrips.length} />
            {upcoming.isPending ? (
              <SectionLoading />
            ) : upcoming.isError &&
              upcomingTrips.length === 0 &&
              savedTrips.length === 0 ? (
              <InlineError
                message="Upcoming trips aren’t available."
                onRetry={() => upcoming.refetch()}
              />
            ) : upcomingTrips.length === 0 ? (
              <Text style={styles.emptySection}>
                {hasActiveQuery
                  ? 'No upcoming trips match your search and filters.'
                  : 'No upcoming trips.'}
              </Text>
            ) : (
              upcomingTrips.map(trip => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  onPress={
                    onSelectTrip ? () => onSelectTrip(trip.id) : undefined
                  }
                />
              ))
            )}

            <SectionHeading
              title="Previous trips"
              count={previousTrips.length}
            />
          </View>
        }
        ListEmptyComponent={
          previous.isPending ? (
            <SectionLoading />
          ) : previous.isError && savedTrips.length === 0 ? (
            <InlineError
              message="Previous trips aren’t available."
              onRetry={() => previous.refetch()}
            />
          ) : (
            <Text style={styles.emptySection}>
              {hasActiveQuery
                ? 'No previous trips match your search and filters.'
                : 'No previous trips.'}
            </Text>
          )
        }
        ListFooterComponent={
          previous.isFetchingNextPage ? (
            <ActivityIndicator
              accessibilityLabel="Loading more trips"
              color={colors.accent}
              style={styles.footer}
            />
          ) : previous.isFetchNextPageError ? (
            <InlineError
              message="Couldn’t load more trips."
              onRetry={() => previous.fetchNextPage()}
            />
          ) : undefined
        }
      />
      <TripFilters
        destination={destination}
        previousStatus={previousStatus}
        visible={filtersVisible}
        onClose={() => setFiltersVisible(false)}
        onDestinationChange={setDestination}
        onPreviousStatusChange={setPreviousStatus}
        onReset={() => {
          setDestination(undefined);
          setPreviousStatus(undefined);
        }}
      />
    </SafeAreaView>
  );
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${title}, ${count} ${count === 1 ? 'trip' : 'trips'}`}
      accessibilityRole="header"
      style={styles.sectionHeading}
    >
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionCount}>{count}</Text>
    </View>
  );
}

function SectionLoading() {
  return (
    <ActivityIndicator
      accessibilityLabel="Loading filtered trips"
      color={colors.accent}
      style={styles.sectionLoading}
    />
  );
}

function TripFilters({
  destination,
  previousStatus,
  visible,
  onClose,
  onDestinationChange,
  onPreviousStatusChange,
  onReset,
}: {
  destination?: string;
  previousStatus?: PreviousStatus;
  visible: boolean;
  onClose: () => void;
  onDestinationChange: (value: string | undefined) => void;
  onPreviousStatusChange: (value: PreviousStatus | undefined) => void;
  onReset: () => void;
}) {
  const hasFilters = destination !== undefined || previousStatus !== undefined;

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityLabel="Close filters"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.modalBackdrop}
        />
        <SafeAreaView
          accessibilityViewIsModal
          edges={['bottom']}
          style={styles.filterPanel}
        >
          <ScrollView contentContainerStyle={styles.filterContent}>
            <View style={styles.filterHeader}>
              <Text accessibilityRole="header" style={styles.filterTitle}>
                Filter trips
              </Text>
              {hasFilters ? (
                <Pressable
                  accessibilityLabel="Reset all filters"
                  accessibilityRole="button"
                  onPress={onReset}
                  style={styles.resetButton}
                >
                  <Text style={styles.resetButtonText}>Reset</Text>
                </Pressable>
              ) : null}
            </View>

            <Text accessibilityRole="header" style={styles.filterGroupTitle}>
              Destination
            </Text>
            <View style={styles.choiceRow}>
              <FilterChoice
                label="Anywhere"
                selected={destination === undefined}
                onPress={() => onDestinationChange(undefined)}
              />
              {destinations.map(city => (
                <FilterChoice
                  key={city}
                  label={city}
                  selected={destination === city}
                  onPress={() => onDestinationChange(city)}
                />
              ))}
            </View>

            <Text accessibilityRole="header" style={styles.filterGroupTitle}>
              Previous trip status
            </Text>
            <View style={styles.choiceRow}>
              <FilterChoice
                label="Any status"
                selected={previousStatus === undefined}
                onPress={() => onPreviousStatusChange(undefined)}
              />
              <FilterChoice
                label="Completed"
                selected={previousStatus === 'completed'}
                onPress={() => onPreviousStatusChange('completed')}
              />
              <FilterChoice
                label="Cancelled"
                selected={previousStatus === 'cancelled'}
                onPress={() => onPreviousStatusChange('cancelled')}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={styles.doneButton}
            >
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function FilterChoice({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.choice, selected ? styles.selectedChoice : undefined]}
    >
      <Text
        style={[
          styles.choiceText,
          selected ? styles.selectedChoiceText : undefined,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function InlineError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View accessibilityRole="alert" style={styles.inlineError}>
      <Text style={styles.inlineErrorText}>{message}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        style={styles.inlineAction}
      >
        <Text style={styles.inlineActionText}>Retry</Text>
      </Pressable>
    </View>
  );
}

function ScreenMessage({
  message,
  detail,
  actionLabel,
  loading = false,
  onAction,
}: {
  message: string;
  detail?: string;
  actionLabel?: string;
  loading?: boolean;
  onAction?: () => void;
}) {
  return (
    <SafeAreaView style={styles.messageScreen}>
      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading trips"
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
    paddingBottom: 48,
    paddingHorizontal: spacing.medium,
  },
  screenTitle: {
    color: colors.ink,
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
    marginTop: spacing.medium,
  },
  intro: {
    color: colors.mutedInk,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 4,
  },
  searchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: spacing.large,
  },
  searchInput: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    color: colors.ink,
    flex: 1,
    fontSize: 16,
    minHeight: 50,
    minWidth: 180,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  filterButton: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 15,
  },
  filterButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '700',
  },
  filterCount: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 10,
    justifyContent: 'center',
    marginLeft: 7,
    minWidth: 20,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  filterCountText: {
    color: colors.ink,
    fontSize: 11,
    fontWeight: '800',
  },
  refreshNotice: {
    backgroundColor: colors.warningSoft,
    borderRadius: 12,
    marginTop: spacing.medium,
    padding: 12,
  },
  refreshNoticeText: {
    color: colors.warning,
    fontSize: 14,
    lineHeight: 20,
  },
  offlineNotice: {
    backgroundColor: colors.warningSoft,
    borderRadius: 12,
    marginTop: spacing.medium,
    padding: 12,
  },
  offlineNoticeText: {
    color: colors.warning,
    fontSize: 14,
    lineHeight: 20,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    marginTop: 30,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  sectionCount: {
    color: colors.mutedInk,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  emptySection: {
    color: colors.mutedInk,
    fontSize: 15,
    lineHeight: 22,
    paddingVertical: 10,
  },
  sectionLoading: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.medium,
  },
  inlineError: {
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  inlineErrorText: {
    color: colors.danger,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    marginRight: 8,
  },
  inlineAction: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 10,
  },
  inlineActionText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: '800',
  },
  footer: {
    paddingVertical: spacing.large,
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
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    backgroundColor: 'rgba(15, 24, 21, 0.45)',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  filterPanel: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '84%',
  },
  filterContent: {
    paddingHorizontal: spacing.large,
    paddingTop: spacing.large,
  },
  filterHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  filterTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  resetButton: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
  },
  resetButtonText: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
  filterGroupTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
    marginTop: spacing.large,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
  },
  selectedChoice: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  choiceText: {
    color: colors.mutedInk,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedChoiceText: {
    color: colors.accent,
  },
  doneButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: 14,
    justifyContent: 'center',
    marginBottom: spacing.medium,
    marginTop: 30,
    minHeight: 50,
  },
  doneButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '800',
  },
});
