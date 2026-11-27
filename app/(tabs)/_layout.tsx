import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { hapticsService } from '../../services/hapticsService';
import { useTheme } from '../../context/ThemeContext';

export default function TabsLayout() {
  const { colors, isDark, isGlassy } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.electricCyanText,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: [
          styles.tabBar,
          {
            borderColor: colors.tabBarBorder,
            shadowOpacity: isDark ? 0.48 : 0.12,
            shadowColor: isDark ? '#000000' : '#4C1D95',
          },
          isGlassy &&
            Platform.OS === 'web' &&
            ({ backdropFilter: 'blur(22px)', WebkitBackdropFilter: 'blur(22px)' } as any),
        ],
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
        tabBarBackground: () => (
          <View
            style={[
              styles.glassBackground,
              { backgroundColor: colors.tabBarBg },
            ]}
          />
        ),
      }}
      screenListeners={{
        tabPress: () => {
          hapticsService.selection();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'grid' : 'grid-outline'}
              size={22}
              color={focused ? colors.electricCyanText : color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="setup"
        options={{
          title: 'New Session',
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.centerIconWrapper,
                {
                  backgroundColor: focused
                    ? colors.neonPurple
                    : `${colors.neonPurple}18`,
                  borderColor: focused
                    ? colors.neonPurpleLight
                    : `${colors.neonPurple}40`,
                },
                focused && {
                  shadowColor: colors.neonPurple,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.6 : 0.35,
                  shadowRadius: 8,
                  elevation: 4,
                },
              ]}
            >
              <Ionicons
                name="sparkles"
                size={20}
                color={focused ? '#FFFFFF' : colors.neonPurpleText}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? 'time' : 'time-outline'}
              size={22}
              color={focused ? colors.electricCyanText : color}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 24 : 16,
    left: 20,
    right: 20,
    elevation: 10,
    backgroundColor: 'transparent',
    borderRadius: 28,
    height: 64,
    borderTopWidth: 0,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 6 : 8,
    paddingTop: 8,
    overflow: 'hidden',
  },
  glassBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
    letterSpacing: 0.2,
  },
  tabBarItem: {
    paddingVertical: 2,
  },
  centerIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
