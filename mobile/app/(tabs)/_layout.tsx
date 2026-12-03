import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Pressable } from 'react-native';

import { useAuth } from '../../src/auth/AuthProvider';

export default function TabsLayout() {
  const { signOut } = useAuth();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#e8590c',
        headerRight: () => (
          <Pressable onPress={signOut} style={{ paddingHorizontal: 16 }} accessibilityLabel="Sign out">
            <Ionicons name="log-out-outline" size={22} color="#495057" />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Discover',
          tabBarIcon: ({ color, size }) => <Ionicons name="flame" color={typeof color === 'string' ? color : undefined} size={size} />,
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: 'Matches',
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" color={typeof color === 'string' ? color : undefined} size={size} />,
        }}
      />
    </Tabs>
  );
}
