import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NotificationBanner } from '../components/common/NotificationBanner';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { RootStackParamList } from '../types/navigation';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';

const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function RootNavigator() {
  const { user, isLoading } = useAuth();
  const { theme } = useTheme();
  const { colors, mode } = theme;

  const base = mode === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const handleBannerPress = (tripId: string, type: string) => {
    if (!navigationRef.isReady()) return;
    if (type === 'chat_message') {
      navigationRef.navigate('Main', {
        screen: 'TripsTab',
        params: { screen: 'TripChat', params: { tripId } },
      });
    } else {
      navigationRef.navigate('Main', {
        screen: 'TripsTab',
        params: { screen: 'TripDetail', params: { tripId } },
      });
    }
  };

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
      {user ? <NotificationBanner onPressTrip={handleBannerPress} /> : null}
    </NavigationContainer>
  );
}
