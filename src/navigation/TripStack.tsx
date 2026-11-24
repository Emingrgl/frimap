import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../context/ThemeContext';
import type { TripStackParamList } from '../types/navigation';
import { TripsListScreen } from '../screens/trips/TripsListScreen';
import { CreateTripScreen } from '../screens/trips/CreateTripScreen';
import { JoinTripScreen } from '../screens/trips/JoinTripScreen';
import { TripDetailScreen } from '../screens/trips/TripDetailScreen';
import { ReorderStopsScreen } from '../screens/trips/ReorderStopsScreen';
import { PlaceSearchScreen } from '../screens/map/PlaceSearchScreen';
import { TransportScreen } from '../screens/transport/TransportScreen';
import { WeatherScreen } from '../screens/weather/WeatherScreen';
import { MembersScreen } from '../screens/social/MembersScreen';
import { TripChatScreen } from '../screens/social/TripChatScreen';
import { ExpensesScreen } from '../screens/expenses/ExpensesScreen';
import { AddExpenseScreen } from '../screens/expenses/AddExpenseScreen';

const Stack = createNativeStackNavigator<TripStackParamList>();

export function TripStack() {
  const { theme } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: theme.colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="TripsList" component={TripsListScreen} options={{ title: 'Seyahatlerim' }} />
      <Stack.Screen name="CreateTrip" component={CreateTripScreen} options={{ title: 'Yeni Seyahat' }} />
      <Stack.Screen name="JoinTrip" component={JoinTripScreen} options={{ title: 'Seyahate Katıl' }} />
      <Stack.Screen name="TripDetail" component={TripDetailScreen} options={{ title: 'Seyahat' }} />
      <Stack.Screen
        name="PlaceSearch"
        component={PlaceSearchScreen}
        options={{ title: 'Durak Ekle', animation: 'slide_from_bottom' }}
      />
      <Stack.Screen name="ReorderStops" component={ReorderStopsScreen} options={{ title: 'Durakları Sırala' }} />
      <Stack.Screen name="Transport" component={TransportScreen} options={{ title: 'Ulaşım Seçenekleri' }} />
      <Stack.Screen name="Weather" component={WeatherScreen} options={{ title: 'Hava Durumu' }} />
      <Stack.Screen name="Members" component={MembersScreen} options={{ title: 'Katılımcılar' }} />
      <Stack.Screen name="TripChat" component={TripChatScreen} options={{ title: 'Seyahat Sohbeti' }} />
      <Stack.Screen name="Expenses" component={ExpensesScreen} options={{ title: 'Bütçe ve Harcamalar' }} />
      <Stack.Screen
        name="AddExpense"
        component={AddExpenseScreen}
        options={({ route }) => ({ title: route.params.expenseId ? 'Harcamayı Düzenle' : 'Harcama Ekle' })}
      />
    </Stack.Navigator>
  );
}
