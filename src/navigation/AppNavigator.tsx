import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';
import { useColorScheme } from 'react-native';
import { useSyzygyTheme } from 'syzygy-ui-rn';

import { StartScreen } from './StartScreen';

export type RootStackParamList = {
  Start: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

/** The navigation shell, themed from the UI library. Add your screens here. */
function AppNavigator(): React.JSX.Element {
  const isDark = useColorScheme() === 'dark';
  const { colors } = useSyzygyTheme().theme;
  const base = isDark ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer
      theme={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.primary,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Start" component={StartScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default AppNavigator;
