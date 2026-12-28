import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSyzygyTheme } from 'syzygy-ui-rn';

import { displayName } from '../../app.json';

/** The blank screen the app launches to. Replace it with your first screen. */
export function StartScreen(): React.JSX.Element {
  const { colors, typography } = useSyzygyTheme().theme;
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[typography.largeTitle, { color: colors.textPrimary }]}>
        {displayName}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
