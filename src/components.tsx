import React, { PropsWithChildren } from "react";
import { Platform, Pressable, StyleProp, StyleSheet, TextInputProps, View, ViewProps, ViewStyle } from "react-native";
import { Text, TextInput } from "./components/Typography";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronLeft } from "lucide-react-native";
import { colors, fonts, radius, spacing } from "./theme";

const paletteShadow = Platform.select({
  web: { boxShadow: "0 3px 10px rgba(25,58,54,0.06)" },
  default: { shadowColor: colors.ink, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 }
});

const paletteStyles = StyleSheet.create({
  card: { borderColor: colors.line, borderWidth: 1, borderRadius: radius.md, ...paletteShadow },
  glass: { borderColor: colors.line, borderWidth: 1, borderRadius: radius.md, ...paletteShadow },
  field: { color: colors.ink, backgroundColor: colors.white, borderColor: colors.line, borderWidth: 1, borderRadius: radius.md },
  buttonText: { color: colors.white, fontFamily: fonts.title },
  title: { color: colors.ink, fontFamily: fonts.heading },
  headerTitle: { color: colors.deep, fontFamily: fonts.title },
  headerBack: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.mint, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  muted: { color: colors.muted, fontFamily: fonts.body },
  badge: { fontFamily: fonts.label },
  rowTitle: { color: colors.ink, fontFamily: fonts.title },
  iconWell: { backgroundColor: colors.mint },
  pressed: { opacity: 0.92, borderColor: colors.coral },
  metricLabel: { color: colors.muted, fontFamily: fonts.label },
  metricValue: { color: colors.ink, fontFamily: fonts.heading },
  metricSub: { color: colors.muted, fontFamily: fonts.caption }
});

type AppIcon = React.ComponentType<{ color?: string; size?: number }>;

type GradientColors = React.ComponentProps<typeof LinearGradient>["colors"];
export function Screen({ children, background }:PropsWithChildren<{ background?: GradientColors }>) { return <LinearGradient colors={background ?? [colors.bgDeep, colors.bg, colors.bgEdge]} start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>{children}</LinearGradient>; }
export function Card({ children, style, contentStyle, ...props }: PropsWithChildren<ViewProps & { contentStyle?: StyleProp<ViewStyle> }>) {
  return <View {...props} style={[styles.card, paletteStyles.card, style]}><View style={[styles.cardContent, contentStyle]}>{children}</View></View>;
}
export function GlassCard({ children, style, contentStyle, ...props }: PropsWithChildren<ViewProps & { contentStyle?: StyleProp<ViewStyle>; intensity?: number }>) {
  return <View {...props} style={[styles.glassShell, paletteStyles.glass, style]}>
    <LinearGradient colors={[colors.card, colors.card, colors.glassTint]} locations={[0, 0.45, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]} />
    <View style={[styles.glassContent, contentStyle]}>{children}</View>
  </View>;
}
export function Field(props:TextInputProps){return <TextInput placeholderTextColor={colors.faint} accessibilityLabel={props.accessibilityLabel || props.placeholder} {...props} style={[styles.field,paletteStyles.field,props.style]}/>}
export function Button({ title, onPress, disabled = false, icon: Icon }: { title: string; onPress: () => void; disabled?: boolean; icon?: AppIcon }) { return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} hitSlop={4} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.buttonPressable, (pressed || disabled) && { opacity: .78 }]}><LinearGradient colors={disabled ? [colors.disabledBg, colors.disabledBg] : [colors.coral, colors.rose]} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={styles.button}><View style={styles.buttonContent}>{Icon ? <Icon color={disabled ? colors.disabledText : colors.white} size={18} /> : null}<Text selectable style={[styles.buttonText, paletteStyles.buttonText, disabled && { color: colors.disabledText }]}>{title}</Text></View></LinearGradient></Pressable> }
export function Title({children}:{children:React.ReactNode}){return <Text selectable accessibilityRole="header" style={[styles.title,paletteStyles.title]}>{children}</Text>}
export function Muted({children}:{children:React.ReactNode}){return <Text selectable style={[styles.muted,paletteStyles.muted]}>{children}</Text>}
export function Badge({ label, tone = "rose" }: { label: string; tone?: "rose" | "green" | "amber" | "purple" | "plain" }) {
  const fg = tone === "green" ? colors.green : tone === "amber" ? colors.gold : tone === "purple" ? colors.gold : tone === "plain" ? colors.muted : colors.primary;
  const bg = tone === "plain" ? `${colors.ink}0D` : tone === "amber" || tone === "purple" ? `${colors.gold}1F` : `${colors.primary}1A`;
  return <Text selectable style={[styles.badge, paletteStyles.badge, { color: fg, borderColor: tone === "plain" ? colors.line : fg, backgroundColor: bg }]}>{label}</Text>;
}
export function Header({ title, subtitle, right, navigation }: { title: string; subtitle?: string; right?: React.ReactNode; navigation?: { canGoBack?: () => boolean; goBack?: () => void } }) {
  const showBack = Boolean(navigation?.canGoBack?.());
  return <View style={styles.header}>{showBack ? <Pressable accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} onPress={() => navigation?.goBack?.()} style={({ pressed }) => [paletteStyles.headerBack, pressed && { opacity: 0.7 }]}><ChevronLeft color={colors.deep} size={20} /></Pressable> : null}<View style={{ flex: 1 }}><Text selectable accessibilityRole="header" style={[styles.headerTitle,paletteStyles.headerTitle]}>{title}</Text>{subtitle ? <Muted>{subtitle}</Muted> : null}</View>{right ? <View style={styles.headerRight}>{right}</View> : null}</View>;
}
export function RowButton({ title, subtitle, onPress, icon: Icon }: { title: string; subtitle?: string; onPress: () => void; icon?: AppIcon }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title} onPress={onPress}>{({ pressed }) => <Card style={[styles.rowButton, pressed && styles.pressed, pressed && paletteStyles.pressed]} contentStyle={styles.rowButtonContent}>{Icon ? <View style={[styles.iconWell,paletteStyles.iconWell]}><Icon color={colors.primary} size={19} /></View> : null}<View style={{ flex: 1 }}><Text selectable style={[styles.rowTitle,paletteStyles.rowTitle]}>{title}</Text>{subtitle ? <Muted>{subtitle}</Muted> : null}</View><Text style={styles.chev}>{">"}</Text></Card>}</Pressable>;
}
export function Metric({ label, value, sub, tone = colors.rose }: { label: string; value: string; sub?: string; tone?: string }) {
  return <Card style={styles.metric}><Text selectable style={[styles.metricLabel,paletteStyles.metricLabel]}>{label}</Text><Text selectable style={[styles.metricValue,paletteStyles.metricValue, { color: tone }]}>{value}</Text>{sub ? <Text selectable style={[styles.metricSub,paletteStyles.metricSub]}>{sub}</Text> : null}</Card>;
}
export function EmptyState({ title, body, icon: Icon, actionLabel, onAction }: { title: string; body?: string; icon?: AppIcon; actionLabel?: string; onAction?: () => void }) {
  return <Card contentStyle={styles.empty}>{Icon ? <View style={[styles.iconWell, paletteStyles.iconWell]}><Icon color={colors.primary} size={20} /></View> : null}<Text selectable style={[styles.rowTitle, paletteStyles.rowTitle]}>{title}</Text>{body ? <Muted>{body}</Muted> : null}{actionLabel && onAction ? <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={6} onPress={onAction} style={({ pressed }) => [styles.emptyAction, pressed && { opacity: .75 }]}><Text style={styles.emptyActionText}>{actionLabel}</Text></Pressable> : null}</Card>;
}
const cardShadow=Platform.select({web:{boxShadow:"0 8px 18px rgba(67,56,202,0.14)"},default:{shadowColor:"#4338CA",shadowOpacity:.14,shadowRadius:16,shadowOffset:{width:0,height:8},elevation:4}});
const styles=StyleSheet.create({screen:{flex:1},card:{maxWidth:"100%",backgroundColor:colors.card,borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md,overflow:"hidden",...cardShadow},cardContent:{padding:spacing.md},glassShell:{maxWidth:"100%",backgroundColor:colors.glassTint,borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md,overflow:"hidden",...cardShadow},glassContent:{padding:spacing.md},field:{width:"100%",color:colors.text,fontSize:15,lineHeight:21,textAlignVertical:"center",paddingHorizontal:16,paddingVertical:15,backgroundColor:"#FFFFFF",borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md},buttonPressable:{minHeight:52,borderRadius:radius.md,overflow:"hidden"},button:{minHeight:52,borderRadius:radius.md,paddingHorizontal:16,paddingVertical:14,alignItems:"center",justifyContent:"center",overflow:"hidden"},buttonContent:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},buttonText:{flexShrink:1,color:"white",fontSize:16,lineHeight:21,fontWeight:"700",textAlign:"center"},title:{color:colors.text,fontSize:30,lineHeight:36,fontWeight:"800"},headerTitle:{flexShrink:1,color:colors.text,fontSize:22,lineHeight:28,fontWeight:"800"},muted:{color:colors.muted,fontSize:14,lineHeight:20},badge:{alignSelf:"flex-start",borderWidth:1,borderRadius:999,paddingHorizontal:10,paddingVertical:5,fontSize:10,lineHeight:14,fontWeight:"800",overflow:"hidden"},header:{padding:spacing.lg,gap:8,flexDirection:"row",alignItems:"center"},headerRight:{minWidth:42,alignItems:"flex-end"},rowButton:{minHeight:64},rowButtonContent:{flex:1,flexDirection:"row",alignItems:"center",gap:12},rowTitle:{flexShrink:1,color:colors.text,fontSize:16,lineHeight:21,fontWeight:"800",marginBottom:4},chev:{color:colors.muted,fontSize:26,lineHeight:28},iconWell:{width:38,height:38,borderRadius:19,backgroundColor:"rgba(240,90,79,0.10)",alignItems:"center",justifyContent:"center"},pressed:{opacity:.76,transform:[{scale:.99}]},metric:{flexGrow:1,flexBasis:"44%",minHeight:104},metricLabel:{color:colors.faint,fontSize:11,lineHeight:15,textTransform:"uppercase",letterSpacing:.6},metricValue:{fontSize:24,lineHeight:30,fontWeight:"900",marginTop:10},metricSub:{color:colors.muted,fontSize:12,lineHeight:17,marginTop:4},empty:{gap:8,alignItems:"flex-start"},emptyAction:{marginTop:4,minHeight:40,paddingHorizontal:16,borderRadius:999,backgroundColor:colors.coral,alignItems:"center",justifyContent:"center"},emptyActionText:{color:colors.white,fontFamily:fonts.title,fontSize:14,fontWeight:"800"}});
