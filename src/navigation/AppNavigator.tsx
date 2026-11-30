import React from "react";
import { ActivityIndicator, View } from "react-native";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ClipboardList, HeartPulse, Home, ListChecks, ShoppingBag, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../auth";
import { accountStatus } from "../consent";
import { ConsentUpdateScreen } from "../screens/ConsentUpdateScreen";
import { FloatingCoach } from "../components/FloatingCoach";
import { ConnectionErrorScreen } from "../components/StatusViews";
import { colors, fonts, typography } from "../theme";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const authScreens = {
  login: () => require("../screens/AuthScreens").LoginScreen,
  otp: () => require("../screens/AuthScreens").OtpScreen,
  register: () => require("../screens/AuthScreens").RegisterScreen,
  forgot: () => require("../screens/AuthScreens").ForgotPasswordScreen
};
const mainScreens = {
  home: () => require("../screens/MainScreens").HomeScreen,
  store: () => require("../screens/MainScreens").StoreScreen,
  track: () => require("../screens/MainScreens").TrackScreen
};
const featureScreens = {
  onboarding: () => require("../screens/FeatureScreens").OnboardingScreen,
  addReminder: () => require("../screens/FeatureScreens").AddReminderScreen,
  notifications: () => require("../screens/FeatureScreens").NotificationsScreen,
  progress: () => require("../screens/ProgressScreen").ProgressScreen
};
const programScreens = {
  programs: () => require("../screens/converted/ProgramScreens").ProgramsNativeScreen,
  landing: () => require("../screens/converted/ProgramScreens").ProgramLandingScreen,
  dashboard: () => require("../screens/converted/ProgramScreens").ProgramDashboardScreen,
  quiz: () => require("../screens/converted/ProgramScreens").AssessmentQuizScreen,
  report: () => require("../screens/converted/ProgramScreens").AssessmentReportScreen,
  plans: () => require("../screens/converted/ProgramScreens").PlansScreen,
  conditionDashboard: () => require("../screens/converted/ConditionDashboards").ConditionDashboardScreen
};
const careScreens = {
  profile: () => require("../screens/converted/CareScreens").ProfileNativeScreen,
  utility: () => require("../screens/converted/CareScreens").UtilityScreen,
  tests: () => require("../screens/converted/CareScreens").TestsScreen,
  detail: () => require("../screens/converted/CareScreens").DetailScreen,
  experts: () => require("../screens/converted/CareScreens").ExpertsScreen,
  assistant: () => require("../screens/converted/CareScreens").AIAssistantScreen,
  cart: () => require("../screens/converted/CareScreens").CartScreen,
  devicePairing: () => require("../screens/converted/CareScreens").DevicePairingScreen
};
const transactionScreens = {
  storeCheckout: () => require("../screens/converted/TransactionScreens").StoreCheckoutScreen,
  orderConfirmation: () => require("../screens/converted/TransactionScreens").OrderConfirmationScreen,
  paymentConfirmation: () => require("../screens/converted/TransactionScreens").PaymentConfirmationScreen
};
const deviceOnboardingScreens = {
  cgm: () => require("../screens/converted/DeviceOnboardingScreens").DeviceOnboardingCGMScreen,
  scale: () => require("../screens/converted/DeviceOnboardingScreens").DeviceOnboardingScaleScreen,
  generic: () => require("../screens/converted/DeviceOnboardingScreens").DeviceOnboardingGenericScreen
};
const mediaAndSharingScreens = {
  nowPlaying: () => require("../screens/converted/MediaAndSharingScreens").NowPlayingScreen,
  postConsult: () => require("../screens/converted/MediaAndSharingScreens").PostConsultScreen,
  partnerView: () => require("../screens/converted/MediaAndSharingScreens").PartnerViewScreen
};

function MainTabs({ navigation }: { navigation: any }) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = React.useState("Home");
  return <View style={{ flex: 1 }}>
    <Tabs.Navigator screenListeners={({ route }) => ({ focus: () => setActiveTab(route.name) })} screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted, tabBarLabelStyle: { ...typography, fontFamily: fonts.title, fontSize: 10, fontWeight: "700", lineHeight: 13 }, tabBarStyle: { position: "absolute", backgroundColor: "rgba(255,255,255,.96)", borderTopColor: colors.divider, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 8) } }}>
      <Tabs.Screen name="Home" getComponent={mainScreens.home} options={{ tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }} />
      <Tabs.Screen name="Track" getComponent={mainScreens.track} options={{ tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} /> }} />
      <Tabs.Screen name="Store" getComponent={mainScreens.store} options={{ tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} /> }} />
      <Tabs.Screen name="Programs" getComponent={programScreens.programs} options={{ tabBarIcon: ({ color, size }) => <HeartPulse color={color} size={size} /> }} />
      <Tabs.Screen name="Tests" getComponent={careScreens.tests} options={{ tabBarIcon: ({ color, size }) => <ListChecks color={color} size={size} /> }} />
      <Tabs.Screen name="Account" getComponent={careScreens.profile} options={{ tabBarIcon: ({ color, size }) => <User color={color} size={size} /> }} />
    </Tabs.Navigator>
    <FloatingCoach navigation={navigation} visible={activeTab !== "Store" && activeTab !== "Track"} />
  </View>;
}

function AppStack() {
  return <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="Tabs" component={MainTabs} />
    <Stack.Screen name="AddReminder" getComponent={featureScreens.addReminder} />
    <Stack.Screen name="Notifications" getComponent={featureScreens.notifications} />
    <Stack.Screen name="Progress" getComponent={featureScreens.progress} />
    <Stack.Screen name="Search" getComponent={careScreens.utility} initialParams={{ type: "search" }} />
    <Stack.Screen name="Reports" getComponent={careScreens.utility} initialParams={{ type: "reports" }} />
    <Stack.Screen name="Policies" getComponent={careScreens.utility} initialParams={{ type: "policies" }} />
    <Stack.Screen name="HelpCenter" getComponent={careScreens.utility} initialParams={{ type: "help" }} />
    <Stack.Screen name="FoodAnalysis" getComponent={careScreens.utility} initialParams={{ type: "camera" }} />
    <Stack.Screen name="Symptoms" getComponent={careScreens.utility} initialParams={{ type: "symptoms" }} />
    <Stack.Screen name="MealHistory" getComponent={careScreens.utility} initialParams={{ type: "meal-history" }} />
    <Stack.Screen name="DeviceOnboarding" getComponent={careScreens.devicePairing} />
    <Stack.Screen name="ConsultLanding" getComponent={careScreens.experts} />
    <Stack.Screen name="ExpertDirectory" getComponent={careScreens.experts} />
    <Stack.Screen name="Mindfulness" getComponent={careScreens.utility} initialParams={{ type: "mindfulness" }} />
    <Stack.Screen name="OrderHistory" getComponent={careScreens.utility} initialParams={{ type: "orders" }} />
    <Stack.Screen name="PartnerSharing" getComponent={careScreens.utility} initialParams={{ type: "partner" }} />
    <Stack.Screen name="ForgotPassword" getComponent={authScreens.forgot} />
    <Stack.Screen name="ProgramLanding" getComponent={programScreens.landing} />
    <Stack.Screen name="ProgramDashboard" getComponent={programScreens.dashboard} />
    <Stack.Screen name="ConditionDashboard" getComponent={programScreens.conditionDashboard} />
    <Stack.Screen name="AssessmentQuiz" getComponent={programScreens.quiz} />
    <Stack.Screen name="AssessmentReport" getComponent={programScreens.report} />
    <Stack.Screen name="Plans" getComponent={programScreens.plans} />
    <Stack.Screen name="PlanCheckout" getComponent={careScreens.utility} initialParams={{ type: "checkout" }} />
    <Stack.Screen name="Tests" getComponent={careScreens.tests} />
    <Stack.Screen name="HealthTestDetail" getComponent={careScreens.detail} />
    <Stack.Screen name="Experts" getComponent={careScreens.experts} />
    <Stack.Screen name="ExpertBooking" getComponent={careScreens.detail} />
    <Stack.Screen name="AIAssistant" getComponent={careScreens.assistant} />
    <Stack.Screen name="Cart" getComponent={careScreens.cart} />
    <Stack.Screen name="ProductDetail" getComponent={careScreens.detail} />
    <Stack.Screen name="Utility" getComponent={careScreens.utility} />
    <Stack.Screen name="Devices" getComponent={careScreens.utility} initialParams={{ type: "devices" }} />
    <Stack.Screen name="DevicePairing" getComponent={careScreens.devicePairing} />
    <Stack.Screen name="StoreCheckout" getComponent={transactionScreens.storeCheckout} />
    <Stack.Screen name="OrderConfirmation" getComponent={transactionScreens.orderConfirmation} />
    <Stack.Screen name="PaymentConfirmation" getComponent={transactionScreens.paymentConfirmation} />
    <Stack.Screen name="DeviceOnboardingCGM" getComponent={deviceOnboardingScreens.cgm} />
    <Stack.Screen name="DeviceOnboardingScale" getComponent={deviceOnboardingScreens.scale} />
    <Stack.Screen name="DeviceOnboardingGeneric" getComponent={deviceOnboardingScreens.generic} />
    <Stack.Screen name="NowPlaying" getComponent={mediaAndSharingScreens.nowPlaying} />
    <Stack.Screen name="PostConsult" getComponent={mediaAndSharingScreens.postConsult} />
    <Stack.Screen name="PartnerView" getComponent={mediaAndSharingScreens.partnerView} />
  </Stack.Navigator>;
}

function RootStack() {
  const { user, loading, startupError, retrySession, logout } = useAuth();
  if (loading) return <View style={{ flex: 1, backgroundColor: colors.bgDeep, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.rose} /></View>;
  if (startupError) return <ConnectionErrorScreen message={startupError} onRetry={() => { void retrySession(); }} onSignOut={() => { void logout(); }} />;
  return <Stack.Navigator screenOptions={{ headerShown: false, animation: "fade" }}>
    {user ? (!user.profile?.onboarding?.completed ? <Stack.Screen name="Onboarding" getComponent={featureScreens.onboarding} /> : accountStatus(user) === "ok" ? <Stack.Screen name="App" component={AppStack} /> : <Stack.Screen name="ConsentUpdate" component={ConsentUpdateScreen} />) :<><Stack.Screen name="Login" getComponent={authScreens.login} /><Stack.Screen name="Otp" getComponent={authScreens.otp} /><Stack.Screen name="Register" getComponent={authScreens.register} /><Stack.Screen name="ForgotPassword" getComponent={authScreens.forgot} /></>}
  </Stack.Navigator>;
}

export function AppNavigator() {
  const linking = { prefixes: ["yuktha://"], config: { screens: { App: { screens: { Notifications: "notifications", Devices: "devices", Progress: "progress", Tabs: { screens: { Track: "track", Store: "store" } } } } } } } as any;
  return <NavigationContainer linking={linking} theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bgDeep, text: colors.text, primary: colors.primary, card: colors.card, border: colors.border } }}><RootStack /></NavigationContainer>;
}
