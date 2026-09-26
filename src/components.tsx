import React, { PropsWithChildren } from "react";
import { Platform, Pressable, StyleProp, StyleSheet, TextInputProps, View, ViewProps, ViewStyle } from "react-native";
import { Text, TextInput } from "./components/Typography";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, spacing } from "./theme";

type AppIcon = React.ComponentType<{ color?: string; size?: number }>;

type GradientColors = React.ComponentProps<typeof LinearGradient>["colors"];
export function Screen({ children, background }:PropsWithChildren<{ background?: GradientColors }>) { return <LinearGradient colors={background ?? [colors.bgDeep, colors.bg, colors.bgEdge]} start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>{children}</LinearGradient>; }
export function Card({ children, style, contentStyle, ...props }: PropsWithChildren<ViewProps & { contentStyle?: StyleProp<ViewStyle> }>) {
  return <View {...props} style={[styles.card, style]}><View style={[styles.cardContent, contentStyle]}>{children}</View></View>;
}
export function GlassCard({ children, style, contentStyle, ...props }: PropsWithChildren<ViewProps & { contentStyle?: StyleProp<ViewStyle>; intensity?: number }>) {
  return <View {...props} style={[styles.glassShell, style]}>
    <LinearGradient pointerEvents="none" colors={[colors.card, colors.card, colors.glassTint]} locations={[0, 0.45, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
    <View style={[styles.glassContent, contentStyle]}>{children}</View>
  </View>;
}
export function Field(props:TextInputProps){return <TextInput placeholderTextColor={colors.faint} accessibilityLabel={props.accessibilityLabel || props.placeholder} {...props} style={[styles.field,props.style]}/>}
export function Button({ title, onPress, disabled = false, icon: Icon }: { title: string; onPress: () => void; disabled?: boolean; icon?: AppIcon }) { return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} hitSlop={4} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.buttonPressable, (pressed || disabled) && { opacity: .7 }]}><LinearGradient colors={disabled ? [colors.disabledBg, colors.disabledBg] : [colors.primary, colors.gold]} start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={styles.button}><View style={styles.buttonContent}>{Icon ? <Icon color={disabled ? colors.disabledText : "white"} size={18} /> : null}<Text selectable style={[styles.buttonText, disabled && { color: colors.disabledText }]}>{title}</Text></View></LinearGradient></Pressable> }
export function Title({children}:{children:React.ReactNode}){return <Text selectable accessibilityRole="header" style={styles.title}>{children}</Text>}
export function Muted({children}:{children:React.ReactNode}){return <Text selectable style={styles.muted}>{children}</Text>}
export function Badge({ label, tone = "rose" }: { label: string; tone?: "rose" | "green" | "amber" | "purple" | "plain" }) {
  const fg = tone === "green" ? colors.green : tone === "amber" ? colors.gold : tone === "purple" ? colors.gold : tone === "plain" ? colors.muted : colors.primary;
  const bg = tone === "plain" ? "rgba(20,25,30,0.05)" : tone === "amber" || tone === "purple" ? `${colors.gold}1F` : `${colors.primary}1A`;
  return <Text selectable style={[styles.badge, { color: fg, borderColor: tone === "plain" ? "rgba(20,25,30,0.14)" : fg, backgroundColor: bg }]}>{label}</Text>;
}
export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return <View style={styles.header}><View style={{ flex: 1 }}><Text selectable accessibilityRole="header" style={styles.headerTitle}>{title}</Text>{subtitle ? <Muted>{subtitle}</Muted> : null}</View>{right ? <View style={styles.headerRight}>{right}</View> : null}</View>;
}
export function RowButton({ title, subtitle, onPress, icon: Icon }: { title: string; subtitle?: string; onPress: () => void; icon?: AppIcon }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title} onPress={onPress}>{({ pressed }) => <Card style={[styles.rowButton, pressed && styles.pressed]} contentStyle={styles.rowButtonContent}>{Icon ? <View style={styles.iconWell}><Icon color={colors.primary} size={19} /></View> : null}<View style={{ flex: 1 }}><Text selectable style={styles.rowTitle}>{title}</Text>{subtitle ? <Muted>{subtitle}</Muted> : null}</View><Text style={styles.chev}>{">"}</Text></Card>}</Pressable>;
}
export function Metric({ label, value, sub, tone = colors.rose }: { label: string; value: string; sub?: string; tone?: string }) {
  return <Card style={styles.metric}><Text selectable style={styles.metricLabel}>{label}</Text><Text selectable style={[styles.metricValue, { color: tone }]}>{value}</Text>{sub ? <Text selectable style={styles.metricSub}>{sub}</Text> : null}</Card>;
}
export function EmptyState({ title, body, icon: Icon }: { title: string; body?: string; icon?: AppIcon }) {
  return <Card contentStyle={{ gap: 6 }}>{Icon ? <Icon color={colors.rose} size={22} /> : null}<Text style={styles.rowTitle}>{title}</Text>{body ? <Muted>{body}</Muted> : null}</Card>;
}
const cardShadow=Platform.select({web:{boxShadow:"0 8px 14px rgba(26,40,40,0.12)"},default:{shadowColor:"#1A2828",shadowOpacity:.12,shadowRadius:14,shadowOffset:{width:0,height:8},elevation:3}});
const styles=StyleSheet.create({screen:{flex:1},card:{maxWidth:"100%",backgroundColor:colors.card,borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md,overflow:"hidden",...cardShadow},cardContent:{padding:spacing.md},glassShell:{maxWidth:"100%",backgroundColor:colors.glassTint,borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md,overflow:"hidden",...cardShadow},glassContent:{padding:spacing.md},field:{width:"100%",color:colors.text,fontSize:15,lineHeight:21,textAlignVertical:"center",paddingHorizontal:16,paddingVertical:15,backgroundColor:"#FFFFFF",borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md},buttonPressable:{minHeight:52,borderRadius:radius.md,overflow:"hidden"},button:{minHeight:52,borderRadius:radius.md,paddingHorizontal:16,paddingVertical:14,alignItems:"center",justifyContent:"center",overflow:"hidden"},buttonContent:{flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},buttonText:{flexShrink:1,color:"white",fontSize:16,lineHeight:21,fontWeight:"700",textAlign:"center"},title:{color:colors.text,fontSize:30,lineHeight:36,fontWeight:"800"},headerTitle:{flexShrink:1,color:colors.text,fontSize:22,lineHeight:28,fontWeight:"800"},muted:{color:colors.muted,fontSize:14,lineHeight:20},badge:{alignSelf:"flex-start",borderWidth:1,borderRadius:999,paddingHorizontal:10,paddingVertical:5,fontSize:10,lineHeight:14,fontWeight:"800",overflow:"hidden"},header:{padding:spacing.lg,gap:8,flexDirection:"row",alignItems:"center"},headerRight:{minWidth:42,alignItems:"flex-end"},rowButton:{minHeight:64},rowButtonContent:{flex:1,flexDirection:"row",alignItems:"center",gap:12},rowTitle:{flexShrink:1,color:colors.text,fontSize:16,lineHeight:21,fontWeight:"800",marginBottom:4},chev:{color:colors.muted,fontSize:26,lineHeight:28},iconWell:{width:38,height:38,borderRadius:19,backgroundColor:"rgba(240,90,79,0.10)",alignItems:"center",justifyContent:"center"},pressed:{opacity:.76,transform:[{scale:.99}]},metric:{flexGrow:1,flexBasis:"44%",minHeight:104},metricLabel:{color:colors.faint,fontSize:11,lineHeight:15,textTransform:"uppercase",letterSpacing:.6},metricValue:{fontSize:24,lineHeight:30,fontWeight:"900",marginTop:10},metricSub:{color:colors.muted,fontSize:12,lineHeight:17,marginTop:4}});
