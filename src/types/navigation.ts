import type { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type TripStackParamList = {
  TripsList: undefined;
  /** tripId verilirse düzenleme, verilmezse yeni seyahat oluşturma modu. */
  CreateTrip: { tripId?: string } | undefined;
  JoinTrip: undefined;
  TripDetail: { tripId: string; playFromStopId?: string };
  /** defaultDate: yeni durağın varış tarihi (ISO), varsayılan olarak seyahat başlangıcı. */
  PlaceSearch: { tripId: string; defaultDate: string };
  ReorderStops: { tripId: string };
  Transport: { tripId: string; fromStopId: string; toStopId: string };
  Weather: { tripId: string };
  Members: { tripId: string };
  TripChat: { tripId: string };
  Expenses: { tripId: string };
  AddExpense: { tripId: string; expenseId?: string };
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  Settings: undefined;
  Notifications: undefined;
  Legal: undefined;
  Donate: undefined;
};

export type MainTabParamList = {
  TripsTab: NavigatorScreenParams<TripStackParamList>;
  ExploreTab: undefined;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList> | undefined;
};

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Main: NavigatorScreenParams<MainTabParamList>;
};

// useNavigation() çağrılarında tip desteği için
declare global {
  namespace ReactNavigation {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
