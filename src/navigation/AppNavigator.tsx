import React from "react";
import { ActivityIndicator, View } from "react-native";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { FlaskConical, HeartPulse, Home, ListChecks, ShoppingBag, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoginScreen, OtpScreen, RegisterScreen } from "../screens/AuthScreens";
import { AddReminderScreen, NotificationsScreen, OnboardingScreen } from "../screens/FeatureScreens";
import { HomeScreen, StoreScreen, TrackScreen } from "../screens/MainScreens";
import {
  AIAssistantScreen, AssessmentQuizScreen, AssessmentReportScreen, CartScreen, DetailScreen,
  DevicePairingScreen, ExpertsScreen, PlansScreen, ProfileNativeScreen,
  ProgramDashboardScreen, ProgramLandingScreen, ProgramsNativeScreen, TestsScreen, UtilityScreen
} from "../screens/CompleteScreens";
import { useAuth } from "../auth";
import { colors } from "../theme";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function MainTabs() {
  const insets = useSafeAreaInsets();
  return <Tabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: "700" }, tabBarStyle: { position: "absolute", backgroundColor: "rgba(255,255,255,.96)", borderTopColor: colors.divider, height: 60 + insets.bottom, paddingTop: 7, paddingBottom: Math.max(insets.bottom, 6) } }}>
    <Tabs.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }} />
    <Tabs.Screen name="Store" component={StoreScreen} options={{ tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} /> }} />
    <Tabs.Screen name="Programs" component={ProgramsNativeScreen} options={{ tabBarIcon: ({ color, size }) => <HeartPulse color={color} size={size} /> }} />
    <Tabs.Screen name="Track" component={TrackScreen} options={{ tabBarIcon: ({ color, size }) => <ListChecks color={color} size={size} /> }} />
    <Tabs.Screen name="Tests" component={TestsScreen} options={{ tabBarIcon: ({ color, size }) => <FlaskConical color={color} size={size} /> }} />
    <Tabs.Screen name="Account" component={ProfileNativeScreen} options={{ tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }} />
  </Tabs.Navigator>;
}

function AppStack() {
  return <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="AddReminder" component={AddReminderScreen} />
    <Stack.Screen name="Notifications" component={NotificationsScreen} />
    <Stack.Screen name="ProgramLanding" component={ProgramLandingScreen} />
    <Stack.Screen name="ProgramDashboard" component={ProgramDashboardScreen} />
    <Stack.Screen name="AssessmentQuiz" component={AssessmentQuizScreen} />
    <Stack.Screen name="AssessmentReport" component={AssessmentReportScreen} />
    <Stack.Screen name="Plans" component={PlansScreen} />
    <Stack.Screen name="PlanCheckout" component={UtilityScreen} initialParams={{ type: "checkout" }} />
    <Stack.Screen name="Tests" component={TestsScreen} />
    <Stack.Screen name="HealthTestDetail" component={DetailScreen} />
    <Stack.Screen name="Experts" component={ExpertsScreen} />
    <Stack.Screen name="ExpertBooking" component={DetailScreen} />
    <Stack.Screen name="AIAssistant" component={AIAssistantScreen} />
    <Stack.Screen name="Cart" component={CartScreen} />
    <Stack.Screen name="ProductDetail" component={DetailScreen} />
    <Stack.Screen name="Utility" component={UtilityScreen} />
    <Stack.Screen name="DevicePairing" component={DevicePairingScreen} />
  </Stack.Navigator>;
}

function RootStack() {
  const { user, loading } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.bgDeep, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.rose} /></View>;
  return <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
    {user ? (user.profile?.onboarding?.completed ? <Stack.Screen name="App" component={AppStack} /> : <Stack.Screen name="Onboarding" component={OnboardingScreen} />) : <><Stack.Screen name="Login" component={LoginScreen} /><Stack.Screen name="Otp" component={OtpScreen} /><Stack.Screen name="Register" component={RegisterScreen} /></>}
  </Stack.Navigator>;
}

export function AppNavigator() {
  const linking = { prefixes: ["yuktha://"], config: { screens: { App: { screens: { Notifications: "notifications", Tabs: { screens: { Track: "track" } } } } } } } as any;
  return <NavigationContainer linking={linking} theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bgDeep, text: colors.text, primary: colors.primary, card: colors.card, border: colors.border } }}><RootStack /></NavigationContainer>;
}
