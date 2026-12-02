// App entry: onboarding → login → main tabs, plus the practice flow screens.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Linking, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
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
import MockSetupScreen from './src/screens/MockSetupScreen';
import TeachScreen from './src/screens/TeachScreen';
import StudentTestsScreen from './src/screens/StudentTestsScreen';
import TeacherHomeScreen from './src/screens/teacher/TeacherHomeScreen';
import TeacherTestsScreen from './src/screens/teacher/TeacherTestsScreen';
import CreateTestScreen from './src/screens/teacher/CreateTestScreen';
import TestDetailScreen from './src/screens/teacher/TestDetailScreen';
import { refreshReminder } from './src/services/notifications';
import ProgressScreen from './src/screens/ProgressScreen';
import ProfileScreen from './src/screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef();

// Test links: https://<project>.web.app/join/ABC123 opens the app as vivavoice://join/ABC123
function joinCodeFrom(url) {
  const m = /join\/([A-Za-z0-9]{6})/.exec(url || '');
  return m ? m[1].toUpperCase() : null;
}
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.board, card: colors.surface, text: colors.ink, border: colors.line },
};

const TAB_ICONS = {
  Home: ['home', 'home-outline'],
  Library: ['library', 'library-outline'],
  Progress: ['stats-chart', 'stats-chart-outline'],
  Tests: ['clipboard', 'clipboard-outline'],
  Questions: ['school', 'school-outline'],
  Profile: ['person', 'person-outline'],
};

function MainTabs() {
  const { isTeacher } = useData();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.board,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { paddingTop: 4, borderTopColor: colors.line },
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700' },
        tabBarIcon: ({ focused, color }) => (
          <Ionicons name={TAB_ICONS[route.name][focused ? 0 : 1]} size={23} color={color} />
        ),
      })}
    >
      {isTeacher ? (
        <>
          {/* Teacher: class overview, mock tests, class questions, students' results */}
          <Tab.Screen name="Home" component={TeacherHomeScreen} />
          <Tab.Screen name="Tests" component={TeacherTestsScreen} />
          <Tab.Screen name="Questions" component={TeachScreen} />
          <Tab.Screen name="Progress" component={ProgressScreen} />
          <Tab.Screen name="Profile" component={ProfileScreen} />
        </>
      ) : (
        <>
          {/* Student: practice, library, teachers' tests, own progress */}
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Library" component={LibraryScreen} />
          <Tab.Screen name="Tests" component={StudentTestsScreen} />
          <Tab.Screen name="Progress" component={ProgressScreen} />
          <Tab.Screen name="Profile" component={ProfileScreen} />
        </>
      )}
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

function SignedInStack({ pendingJoin, clearPendingJoin }) {
  const { ready, isTeacher } = useData();

  // Open the Tests tab and join the test from a link, once the app is ready.
  useEffect(() => {
    if (!ready || !pendingJoin) return;
    const t = setTimeout(() => {
      if (!navigationRef.isReady()) return;
      if (isTeacher) {
        Alert.alert('This is a student link', `Students open this link to join the test. The code is ${pendingJoin}.`);
      } else {
        navigationRef.navigate('Main', { screen: 'Tests', params: { joinCode: pendingJoin } });
      }
      clearPendingJoin();
    }, 400);
    return () => clearTimeout(t);
  }, [ready, pendingJoin, isTeacher]);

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
      <Stack.Screen name="AddQuestion" component={AddQuestionScreen} options={{ title: 'New question' }} />
      <Stack.Screen name="MockSetup" component={MockSetupScreen} options={{ title: 'Mock viva' }} />
      <Stack.Screen name="CreateTest" component={CreateTestScreen} options={{ title: 'New mock test' }} />
      <Stack.Screen name="TestDetail" component={TestDetailScreen} options={{ title: 'Mock test' }} />
      <Stack.Screen name="LibraryPage" component={LibraryScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Practice" component={PracticeScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="Summary" component={SummaryScreen} />
    </Stack.Navigator>
  );
}

function RootNavigator() {
  const { user, loading } = useAuth();
  const [onboarded, setOnboarded] = useState(null);
  const [pendingJoin, setPendingJoin] = useState(null);

  useEffect(() => {
    hasSeenOnboarding().then(setOnboarded);
    refreshReminder(); // keeps the daily reminder scheduled

    // A test link can open the app (cold start) or arrive while it is running.
    Linking.getInitialURL().then((url) => {
      const code = joinCodeFrom(url);
      if (code) setPendingJoin(code);
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      const code = joinCodeFrom(url);
      if (code) setPendingJoin(code);
    });
    return () => sub.remove();
  }, []);

  if (loading || onboarded === null) return <Loading />;
  // A student who opens a link before logging in skips the intro and joins after login.
  if (!user && !onboarded && !pendingJoin) return <OnboardingScreen onDone={() => setOnboarded(true)} />;
  if (!user) return <LoginScreen joinCode={pendingJoin} />;
  return <SignedInStack pendingJoin={pendingJoin} clearPendingJoin={() => setPendingJoin(null)} />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <DataProvider>
          <NavigationContainer theme={navTheme} ref={navigationRef}>
            <StatusBar style="dark" />
            <RootNavigator />
          </NavigationContainer>
        </DataProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
