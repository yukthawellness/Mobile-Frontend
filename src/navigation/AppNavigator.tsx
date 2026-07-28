import React from "react";
import { ActivityIndicator, View } from "react-native";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { HeartPulse, Home, ListChecks, ShoppingBag, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoginScreen, OtpScreen, RegisterScreen } from "../screens/AuthScreens";
import { OnboardingScreen } from "../screens/FeatureScreens";
import { HomeScreen, StoreScreen, TrackScreen } from "../screens/MainScreens";
import { useAuth } from "../auth";
import { colors } from "../theme";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function MainTabs() {
  const insets = useSafeAreaInsets();
  return <Tabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { fontSize: 10, fontWeight: "700" }, tabBarStyle: { position: "absolute", backgroundColor: "rgba(255,255,255,.96)", borderTopColor: colors.divider, height: 60 + insets.bottom, paddingTop: 7, paddingBottom: Math.max(insets.bottom, 6) } }}>
    <Tabs.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }} />
    <Tabs.Screen name="Store" component={StoreScreen} options={{ tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} /> }} />
    <Tabs.Screen name="Programs" getComponent={() => require("../screens/CompleteScreens").ProgramsNativeScreen} options={{ tabBarIcon: ({ color, size }) => <HeartPulse color={color} size={size} /> }} />
    <Tabs.Screen name="Track" component={TrackScreen} options={{ tabBarIcon: ({ color, size }) => <ListChecks color={color} size={size} /> }} />
    <Tabs.Screen name="Account" getComponent={() => require("../screens/CompleteScreens").ProfileNativeScreen} options={{ tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }} />
  </Tabs.Navigator>;
}

function AppStack() {
  return <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="AddReminder" getComponent={() => require("../screens/FeatureScreens").AddReminderScreen} />
    <Stack.Screen name="Notifications" getComponent={() => require("../screens/FeatureScreens").NotificationsScreen} />
    <Stack.Screen name="ProgramLanding" getComponent={() => require("../screens/CompleteScreens").ProgramLandingScreen} />
    <Stack.Screen name="ProgramDashboard" getComponent={() => require("../screens/CompleteScreens").ProgramDashboardScreen} />
    <Stack.Screen name="AssessmentQuiz" getComponent={() => require("../screens/CompleteScreens").AssessmentQuizScreen} />
    <Stack.Screen name="AssessmentReport" getComponent={() => require("../screens/CompleteScreens").AssessmentReportScreen} />
    <Stack.Screen name="Plans" getComponent={() => require("../screens/CompleteScreens").PlansScreen} />
    <Stack.Screen name="PlanCheckout" getComponent={() => require("../screens/CompleteScreens").UtilityScreen} initialParams={{ type: "checkout" }} />
    <Stack.Screen name="Tests" getComponent={() => require("../screens/CompleteScreens").TestsScreen} />
    <Stack.Screen name="HealthTestDetail" getComponent={() => require("../screens/CompleteScreens").DetailScreen} />
    <Stack.Screen name="Experts" getComponent={() => require("../screens/CompleteScreens").ExpertsScreen} />
    <Stack.Screen name="ExpertBooking" getComponent={() => require("../screens/CompleteScreens").DetailScreen} />
    <Stack.Screen name="AIAssistant" getComponent={() => require("../screens/CompleteScreens").AIAssistantScreen} />
    <Stack.Screen name="Cart" getComponent={() => require("../screens/CompleteScreens").CartScreen} />
    <Stack.Screen name="ProductDetail" getComponent={() => require("../screens/CompleteScreens").DetailScreen} />
    <Stack.Screen name="Utility" getComponent={() => require("../screens/CompleteScreens").UtilityScreen} />
    <Stack.Screen name="DevicePairing" getComponent={() => require("../screens/CompleteScreens").DevicePairingScreen} />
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
