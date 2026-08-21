import {
  NavigationContainer,
  type LinkingOptions,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { colors } from './theme';
import { ItineraryDetailsScreen } from '../features/trips/ItineraryDetailsScreen';
import { TripDetailsScreen } from '../features/trips/TripDetailsScreen';
import { TripsScreen } from '../features/trips/TripsScreen';

export type RootStackParamList = {
  Trips: undefined;
  TripDetails: { tripId: string };
  ItineraryDetails: { tripId: string; itemId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const navigationPathConfig: LinkingOptions<RootStackParamList>['config'] =
  {
    screens: {
      Trips: '',
      TripDetails: 'trips/:tripId',
      ItineraryDetails: 'trips/:tripId/itinerary/:itemId',
    },
  };

export const appLinking: LinkingOptions<RootStackParamList> = {
  prefixes: ['tripdeck://'],
  config: navigationPathConfig,
};

export function AppNavigator() {
  return (
    <NavigationContainer linking={appLinking}>
      <Stack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: colors.canvas },
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.canvas },
          headerTintColor: colors.ink,
          headerTitleStyle: { color: colors.ink, fontWeight: '700' },
        }}
      >
        <Stack.Screen
          name="Trips"
          component={TripsRoute}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="TripDetails"
          component={TripDetailsRoute}
          options={{ title: 'Trip' }}
        />
        <Stack.Screen
          name="ItineraryDetails"
          component={ItineraryDetailsRoute}
          options={{ title: 'Itinerary' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function TripsRoute({ navigation }: TripsRouteProps) {
  return (
    <TripsScreen
      onSelectTrip={tripId => navigation.navigate('TripDetails', { tripId })}
    />
  );
}

function TripDetailsRoute({ navigation, route }: TripDetailsRouteProps) {
  return (
    <TripDetailsScreen
      tripId={route.params.tripId}
      onSelectItineraryItem={itemId =>
        navigation.navigate('ItineraryDetails', {
          tripId: route.params.tripId,
          itemId,
        })
      }
    />
  );
}

function ItineraryDetailsRoute({ route }: ItineraryDetailsRouteProps) {
  return (
    <ItineraryDetailsScreen
      tripId={route.params.tripId}
      itemId={route.params.itemId}
    />
  );
}

type TripsRouteProps = NativeStackScreenProps<RootStackParamList, 'Trips'>;
type TripDetailsRouteProps = NativeStackScreenProps<
  RootStackParamList,
  'TripDetails'
>;
type ItineraryDetailsRouteProps = NativeStackScreenProps<
  RootStackParamList,
  'ItineraryDetails'
>;
