// App entry: onboarding → login → main tabs, plus the practice flow screens.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { DataProvider, useData } from './src/context/DataContext';
import { hasSeenOnboarding } from './src/services/storage';
import { colors } from './src/theme';
import OnboardingScreen from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import LibraryScreen from './src/screens/LibraryScreen';
import QuestionBankScreen from './src/screens/QuestionBankScreen';
import AddQuestionScreen from './src/screens/AddQuestionScreen';
import PracticeScreen from './src/screens/PracticeScreen';
import ResultScreen from './src/screens/ResultScreen';
import SummaryScreen from './src/screens/SummaryScreen';
import ProgressScreen from './src/screens/ProgressScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.board, card: colors.surface, text: colors.ink, border: colors.line },
};

const TAB_ICONS = {
  Home: ['home', 'home-outline'],
  Library: ['library', 'library-outline'],
  Progress: ['stats-chart', 'stats-chart-outline'],
  Profile: ['person', 'person-outline'],
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.board,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { paddingTop: 4, borderTopColor: colors.line },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        tabBarIcon: ({ focused, color }) => (
          <Ionicons name={TAB_ICONS[route.name][focused ? 0 : 1]} size={23} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function Loading() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator size="large" color={colors.board} />
    </View>
  );
}

function SignedInStack() {
  const { ready } = useData();
  if (!ready) return <Loading />;
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800', fontSize: 17 },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="QuestionBank" component={QuestionBankScreen} />
      <Stack.Screen name="AddQuestion" component={AddQuestionScreen} options={{ title: 'New question', presentation: 'modal' }} />
      <Stack.Screen name="Practice" component={PracticeScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="Summary" component={SummaryScreen} />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const [onboarded, setOnboarded] = useState(null);

  useEffect(() => {
    hasSeenOnboarding().then(setOnboarded);
  }, []);

  if (loading || onboarded === null) return <Loading />;
  if (!user && !onboarded) return <OnboardingScreen onDone={() => setOnboarded(true)} />;
  if (!user) return <LoginScreen />;
  return <SignedInStack />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DataProvider>
          <NavigationContainer theme={navTheme}>
            <StatusBar style="dark" />
            <RootNavigator />
          </NavigationContainer>
        </DataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
