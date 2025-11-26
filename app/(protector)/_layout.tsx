import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { NativeHeader } from '@/components/native/NativeHeader';
import { PROTECTOR_TABS, TAB_BAR_STYLE } from '@/constants/tabs';
import { useNavigationStore } from '@/stores/navigationStore';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={TAB_BAR_STYLE.iconSize} style={{ marginBottom: -3 }} {...props} />;
}

function TabBarIconWithBadge({
  name,
  color,
  badgeCount,
}: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
  badgeCount?: number;
}) {
  return (
    <View style={styles.iconContainer}>
      <TabBarIcon name={name} color={color} />
      {badgeCount && badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeCount > 99 ? '99+' : badgeCount}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function ProtectorLayout() {
  const badges = useNavigationStore((state) => state.badges);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: TAB_BAR_STYLE.activeColor,
        tabBarInactiveTintColor: TAB_BAR_STYLE.inactiveColor,
        tabBarStyle: {
          backgroundColor: TAB_BAR_STYLE.backgroundColor,
          height: TAB_BAR_STYLE.height + (Platform.OS === 'ios' ? 20 : 40),
          paddingBottom: Platform.OS === 'ios' ? 20 : 8,
          paddingTop: 8,
          borderTopWidth: 1,
          borderTopColor: '#E5E5E5',
        },
        tabBarLabelStyle: {
          fontSize: TAB_BAR_STYLE.labelFontSize,
          fontWeight: '500',
        },
        headerShown: true,
        lazy: true,
      }}
      initialRouteName="home"
    >
      {PROTECTOR_TABS.map((tab, index) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarLabel: tab.title,
            // TODO: 추후 동적 헤더 기능 개발 시 props 복원
            // header: () => (
            //   <NativeHeader title={tab.headerTitle ?? tab.title} showLogo={tab.showLogo} />
            // ),
            header: () => <NativeHeader />,
            tabBarIcon: ({ color }) => (
              <TabBarIconWithBadge
                name={tab.icon as React.ComponentProps<typeof FontAwesome>['name']}
                color={color}
                badgeCount={badges[index]}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: TAB_BAR_STYLE.activeColor,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
