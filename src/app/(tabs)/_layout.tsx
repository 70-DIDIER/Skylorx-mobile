import { Tabs } from 'expo-router';

import { TabBar } from '@/components/navigation/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="devices" />
      <Tabs.Screen name="automations" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
