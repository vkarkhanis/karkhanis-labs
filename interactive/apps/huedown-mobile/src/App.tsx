import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { BOARD_COLORS } from '@ki/huedown-theme';
import type { RootStackParamList } from './navigation/types';
import { GameScreen } from './screens/GameScreen';
import { HomeScreen } from './screens/HomeScreen';
import { HowToPlayScreen } from './screens/HowToPlayScreen';
import { RulesScreen } from './screens/RulesScreen';
import { SetupScreen } from './screens/SetupScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

// Keeps the space between screens purple while one slides over the other.
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: BOARD_COLORS.felt } };

export function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="light" />
      <NavigationContainer theme={theme}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Setup" component={SetupScreen} />
          <Stack.Screen name="HowToPlay" component={HowToPlayScreen} />
          <Stack.Screen name="Rules" component={RulesScreen} />
          {/* No swiping back, so a game is not lost by accident */}
          <Stack.Screen name="Game" component={GameScreen} options={{ gestureEnabled: false }} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
