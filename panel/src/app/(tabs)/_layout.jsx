import React from 'react';
import { Tabs } from 'expo-router';
import { CustomTabBar } from '../../components/CustomTabBar';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
        }}
      />

      <Tabs.Screen
        name="milestones"
        options={{
          title: 'Milestones',
        }}
      />

      <Tabs.Screen
        name="quick-action"
        options={{
          title: '',
        }}
      />

      <Tabs.Screen
        name="retirements"
        options={{
          title: 'Retire Due',
        }}
      />

      <Tabs.Screen
        name="modules"
        options={{
          title: 'Modules',
        }}
      />
    </Tabs>
  );
}
