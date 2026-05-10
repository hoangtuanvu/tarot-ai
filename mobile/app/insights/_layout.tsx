import { Stack } from 'expo-router';
import { useTheme } from '../../constants/ThemeContext';

export default function InsightsLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    />
  );
}
