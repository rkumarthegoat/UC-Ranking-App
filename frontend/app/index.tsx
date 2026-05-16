import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppSelector } from '../src/hooks/useAppDispatch';
import { COLORS } from '../src/constants/theme';

export default function IndexScreen() {
  const router = useRouter();
  const { user, firebaseToken, isInitialized } = useAppSelector(s => s.auth);

  useEffect(() => {
    if (!isInitialized) return;

    if (!firebaseToken) {
      router.replace('/login');
    } else if (!user) {
      router.replace('/onboarding');
    } else {
      router.replace('/(tabs)/home');
    }
  }, [isInitialized, firebaseToken, user]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={COLORS.primary} size="large" />
    </View>
  );
}
