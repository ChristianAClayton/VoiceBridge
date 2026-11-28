
import { DefaultTheme, ThemeProvider, Stack } from 'expo-router';

// VoiceBridge color theme.
const VoiceBridgeTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#700000',
    background: '#F5EBD8',
    card: '#FFFFFF',
    text: '#4A0000',
    border: '#E5D8C5',
    notification: '#700000',
  },
};

export default function RootLayout() {
  return (
    <ThemeProvider value={VoiceBridgeTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="admin-users" />
      </Stack>
    </ThemeProvider>
  );
}

