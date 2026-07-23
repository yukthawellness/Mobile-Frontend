import React, { PropsWithChildren } from "react";
import { Platform, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewProps, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, spacing } from "./theme";

type AppIcon = React.ComponentType<{ color?: string; size?: number }>;

export function Screen({ children }:PropsWithChildren) { return <LinearGradient colors={[colors.bgDeep, colors.bg, colors.wine]} start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>{children}</LinearGradient>; }
export function Card({children,style}:PropsWithChildren<ViewProps>){return <View style={[styles.card,style]}>{children}</View>}
export function GlassCard({ children, style, contentStyle, intensity = 32, ...props }: PropsWithChildren<ViewProps & { contentStyle?: StyleProp<ViewStyle>; intensity?: number }>) {
  return <View {...props} style={[styles.glassShell, style]}>
    <BlurView
      tint="systemUltraThinMaterialLight"
      intensity={intensity}
      experimentalBlurMethod={Platform.OS === "android" ? "dimezisBlurView" : undefined}
      blurReductionFactor={3}
      style={StyleSheet.absoluteFill}
    />
    <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.74)", "rgba(234,246,243,0.48)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    <View style={[styles.glassContent, contentStyle]}>{children}</View>
  </View>;
}
export function Field(props:TextInputProps){return <TextInput placeholderTextColor={colors.faint} accessibilityLabel={props.accessibilityLabel || props.placeholder} {...props} style={[styles.field,props.style]}/>}
export function Button({title,onPress,disabled=false}:{title:string;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({pressed})=>[(pressed||disabled)&&{opacity:.7}]}><LinearGradient colors={disabled?[colors.disabledBg,colors.disabledBg]:[colors.primary,colors.gold]} start={{x:0,y:.5}} end={{x:1,y:.5}} style={styles.button}><Text selectable style={[styles.buttonText,disabled&&{color:colors.disabledText}]}>{title}</Text></LinearGradient></Pressable>}
export function Title({children}:{children:React.ReactNode}){return <Text selectable accessibilityRole="header" style={styles.title}>{children}</Text>}
export function Muted({children}:{children:React.ReactNode}){return <Text selectable style={styles.muted}>{children}</Text>}
export function Badge({ label, tone = "rose" }: { label: string; tone?: "rose" | "green" | "amber" | "purple" | "plain" }) {
  const fg = tone === "green" ? colors.green : tone === "amber" ? colors.gold : tone === "purple" ? colors.gold : tone === "plain" ? colors.muted : colors.primary;
  const bg = tone === "plain" ? "rgba(234,246,243,0.85)" : tone === "amber" || tone === "purple" ? "rgba(201,150,43,0.12)" : "rgba(155,35,53,0.09)";
  return <Text selectable style={[styles.badge, { color: fg, borderColor: tone === "plain" ? "rgba(100,180,170,0.30)" : fg, backgroundColor: bg }]}>{label}</Text>;
}
export function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return <View style={styles.header}><View style={{ flex: 1 }}><Title>{title}</Title>{subtitle ? <Muted>{subtitle}</Muted> : null}</View>{right}</View>;
}
export function RowButton({ title, subtitle, onPress, icon: Icon }: { title: string; subtitle?: string; onPress: () => void; icon?: AppIcon }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title} onPress={onPress}>{({ pressed }) => <Card style={[styles.rowButton, pressed && styles.pressed]}>{Icon ? <View style={styles.iconWell}><Icon color={colors.primary} size={19} /></View> : null}<View style={{ flex: 1 }}><Text selectable style={styles.rowTitle}>{title}</Text>{subtitle ? <Muted>{subtitle}</Muted> : null}</View><Text style={styles.chev}>{">"}</Text></Card>}</Pressable>;
}
export function Metric({ label, value, sub, tone = colors.rose }: { label: string; value: string; sub?: string; tone?: string }) {
  return <Card style={styles.metric}><Text selectable style={styles.metricLabel}>{label}</Text><Text selectable style={[styles.metricValue, { color: tone }]}>{value}</Text>{sub ? <Text selectable style={styles.metricSub}>{sub}</Text> : null}</Card>;
}
export function EmptyState({ title, body }: { title: string; body?: string }) {
  return <Card><Text style={styles.rowTitle}>{title}</Text>{body ? <Muted>{body}</Muted> : null}</Card>;
}
const cardShadow=Platform.select({web:{boxShadow:"0 8px 14px rgba(100,180,170,0.12)"},default:{shadowColor:"#64B4AA",shadowOpacity:.12,shadowRadius:14,shadowOffset:{width:0,height:8},elevation:3}});
const styles=StyleSheet.create({screen:{flex:1},card:{maxWidth:"100%",backgroundColor:"rgba(255,255,255,0.78)",borderColor:"rgba(255,255,255,0.92)",borderWidth:1.5,borderRadius:radius.md,padding:spacing.md,...cardShadow},glassShell:{maxWidth:"100%",borderRadius:radius.lg,borderWidth:1,borderColor:"rgba(255,255,255,0.94)",overflow:"hidden",...cardShadow},glassContent:{padding:spacing.md},field:{width:"100%",color:colors.text,fontSize:15,paddingHorizontal:16,paddingVertical:15,backgroundColor:colors.card,borderColor:colors.border,borderWidth:1.5,borderRadius:radius.md},button:{minHeight:52,borderRadius:radius.md,paddingHorizontal:16,paddingVertical:14,alignItems:"center",justifyContent:"center",overflow:"hidden"},buttonText:{color:"white",fontSize:16,fontWeight:"700",textAlign:"center"},title:{color:colors.text,fontSize:30,lineHeight:36,fontWeight:"800"},muted:{color:colors.muted,fontSize:14,lineHeight:21},badge:{alignSelf:"flex-start",borderWidth:1,borderRadius:999,paddingHorizontal:10,paddingVertical:5,fontSize:10,fontWeight:"800",overflow:"hidden"},header:{padding:spacing.lg,gap:8,flexDirection:"row",alignItems:"center"},rowButton:{minHeight:64,flexDirection:"row",alignItems:"center",gap:12},rowTitle:{color:colors.text,fontSize:16,fontWeight:"800",marginBottom:4},chev:{color:colors.muted,fontSize:26},iconWell:{width:38,height:38,borderRadius:19,backgroundColor:"rgba(155,35,53,0.09)",alignItems:"center",justifyContent:"center"},pressed:{opacity:.76,transform:[{scale:.99}]},metric:{width:"48%",minHeight:104},metricLabel:{color:colors.faint,fontSize:11,textTransform:"uppercase",letterSpacing:.6},metricValue:{fontSize:24,fontWeight:"900",marginTop:10},metricSub:{color:colors.muted,fontSize:12,marginTop:4}});
