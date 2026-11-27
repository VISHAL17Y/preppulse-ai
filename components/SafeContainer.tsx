import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface SafeContainerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  disableSafeArea?: boolean;
}

export const SafeContainer: React.FC<SafeContainerProps> = ({
  children,
  style,
  disableSafeArea = false,
}) => {
  const { appTheme, colors, gradients, isGlassy } = useTheme();

  const content = (
    <View style={[styles.inner, style]}>
      {children}
    </View>
  );

  return (
    <View style={[styles.background, { backgroundColor: colors.background }]}>
      <StatusBar style={appTheme.statusBarStyle} backgroundColor={colors.background} />

      {/* Dynamic theme ambient background gradient */}
      <LinearGradient
        colors={gradients.backdrop}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Ambient glowing orbs (amplified in Glassy Mode for frosted refraction) */}
      <View
        style={[
          styles.ambientGlowTop,
          { backgroundColor: appTheme.orbs.topColor },
          isGlassy && styles.glassyOrbLarge,
        ]}
        pointerEvents="none"
      />
      <View
        style={[
          styles.ambientGlowBottom,
          { backgroundColor: appTheme.orbs.bottomColor },
          isGlassy && styles.glassyOrbLarge,
        ]}
        pointerEvents="none"
      />
      {isGlassy ? (
        <View
          style={[
            styles.ambientGlowMid,
            { backgroundColor: appTheme.orbs.midColor },
          ]}
          pointerEvents="none"
        />
      ) : null}

      {disableSafeArea ? content : <SafeAreaView style={styles.safeArea}>{content}</SafeAreaView>}
    </View>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  ambientGlowTop: {
    position: 'absolute',
    top: -80,
    right: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  ambientGlowBottom: {
    position: 'absolute',
    bottom: -60,
    left: -40,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  ambientGlowMid: {
    position: 'absolute',
    top: '38%',
    left: '28%',
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  glassyOrbLarge: {
    width: 320,
    height: 320,
    borderRadius: 160,
  },
});
