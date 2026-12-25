import type { StackScreenProps } from '@react-navigation/stack';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppBar, DestructiveButton, SecondaryButton, spacing, useSyzygyTheme } from 'syzygy-ui-rn';

import { getAuthService } from '../../../di/AppModule';
import type { RootStackParamList } from '../../../navigation/AppNavigator';

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
});

/** Authenticated landing screen. Replace with your first feature. */
export function HomeScreen({
  navigation,
}: StackScreenProps<RootStackParamList, 'Home'>): React.JSX.Element {
  const { theme } = useSyzygyTheme();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <AppBar title="Home" />
      <View style={styles.content}>
        <Text style={[theme.typography.body, { color: theme.colors.textPrimary }]}>
          You are signed in.
        </Text>
        <SecondaryButton title="Settings" onPress={() => navigation.navigate('Settings')} />
        <DestructiveButton title="Sign out" onPress={() => getAuthService().logout()} />
      </View>
    </SafeAreaView>
  );
}
