import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { Provider } from 'react-redux';
import { store } from '../src/store';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { onAuthChange, getIdToken } from '../src/utils/firebase';
import { setToken, fetchProfile, setInitialized } from '../src/store/slices/authSlice';

function AppProviders({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await getIdToken(firebaseUser);
          store.dispatch(setToken(token));
          await store.dispatch(fetchProfile(token));
        } catch {
          store.dispatch(setInitialized());
        }
      } else {
        store.dispatch(setToken(null));
        store.dispatch(setInitialized());
      }
    });
    return unsubscribe;
  }, []);

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <Provider store={store}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar style="light" />
        <AppProviders>
          <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="matchmaking" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="game" options={{ animation: 'slide_from_right', gestureEnabled: false }} />
            <Stack.Screen name="profile" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="leaderboard" options={{ animation: 'slide_from_right' }} />
          </Stack>
        </AppProviders>
      </GestureHandlerRootView>
    </Provider>
  );
}
