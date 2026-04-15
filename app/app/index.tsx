import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useApp } from '../src/context/AppContext';
import { useTheme } from '../src/hooks/useTheme';
import LoginScreen from '../src/screens/LoginScreen';

export default function Index() {
  const { isAuthenticated, loading } = useApp();
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/devices" />;
  }

  return <LoginScreen />;
}
