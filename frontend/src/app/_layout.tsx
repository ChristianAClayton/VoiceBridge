
import { DefaultTheme, ThemeProvider, Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="dashboard" />
        <Stack.Screen name="explore" />
        <Stack.Screen name="admin-users" />
      </Stack>
    </ThemeProvider>
  );
}

