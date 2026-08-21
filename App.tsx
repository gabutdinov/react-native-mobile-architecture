import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from './src/app/dependencies';
import { AppNavigator } from './src/app/AppNavigator';
import { BackgroundSyncController } from './src/app/background/BackgroundSyncController';
import { connectQueryFocus } from './src/app/queryFocus';

function App() {
  useEffect(() => connectQueryFocus(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <BackgroundSyncController />
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" />
        <AppNavigator />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

export default App;
