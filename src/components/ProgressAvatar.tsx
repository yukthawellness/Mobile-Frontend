import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import { colors } from "../theme";

export type ProgressMood = "thriving" | "good" | "steady" | "slipping" | "resting";

const SKIN = "#F0B08A";
const SKIN_SHADE = "#E8A87F";
const HAIR = "#2B2118";
const SHIRT = "#2F6FB8";
const TROUSER = "#243447";
const INK = colors.text;

const AURA: Record<ProgressMood, string> = {
  thriving: colors.green,
  good: "#3E9CC0",
  steady: colors.gold,
  slipping: colors.primary,
  resting: "#9AA6A6"
};

// Breathing speed reads as mood on its own: elated is quick and buoyant, resting is slow.
const BREATH_MS: Record<ProgressMood, number> = {
  thriving: 1100, good: 1500, steady: 1800, slipping: 2100, resting: 2600
};

/** Honours the OS "reduce motion" setting, and keeps honouring it if it changes while open. */
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => { if (alive) setReduced(value); }).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => { alive = false; sub?.remove?.(); };
  }, []);
  return reduced;
}

/**
 * The progress character.
 *
 * Two forms share one component: a drawn SVG character, and a caricature generated from the
 * member's photo when they have opted in. Both get the same motion, so the dashboard feels
 * identical whichever a member is using and neither path is the "lesser" one.
 *
 * Motion is idle breathing plus a small pop whenever the mood changes, and a blink that only
 * the drawn character can do. All of it is skipped under "reduce motion".
 *
 * Low moods are concerned and warm, never disappointed: a member logging little is often a
 * member whose condition is flaring, and the character must not read as scolding them.
 */
export function ProgressAvatar({ mood = "good", size = 150, imageUrl, animate = true }: {
  mood?: ProgressMood;
  size?: number;
  imageUrl?: string | null;
  animate?: boolean;
}) {
  const height = Math.round(size * (190 / 120));
  const reducedMotion = useReducedMotion();
  const moving = animate && !reducedMotion;

  const breath = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!moving) { breath.setValue(0); return; }
    const half = BREATH_MS[mood] ?? 1500;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(breath, { toValue: 1, duration: half, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(breath, { toValue: 0, duration: half, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    ]));
    loop.start();
    return () => loop.stop();
  }, [moving, mood, breath]);

  useEffect(() => {
    if (!moving) { pop.setValue(1); return; }
    pop.setValue(0.88);
    const spring = Animated.spring(pop, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true });
    spring.start();
    return () => spring.stop();
  }, [moving, mood, pop]);

  // A generated caricature is a still image, so it cannot blink — only the drawn face can.
  useEffect(() => {
    if (!moving || imageUrl) { setBlinking(false); return; }
    let closeTimer: ReturnType<typeof setTimeout>;
    let nextTimer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      nextTimer = setTimeout(() => {
        setBlinking(true);
        closeTimer = setTimeout(() => { setBlinking(false); schedule(); }, 130);
      }, 2600 + Math.random() * 2800);
    };
    schedule();
    return () => { clearTimeout(nextTimer); clearTimeout(closeTimer); };
  }, [moving, imageUrl]);

  const lift = breath.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });
  const swell = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.022] });
  const motionStyle = { transform: [{ translateY: lift }, { scale: Animated.multiply(swell, pop) }] };

  if (imageUrl) {
    return <Animated.View style={[
      portrait.frame,
      { width: size, height: size, borderRadius: size / 2, borderColor: AURA[mood] },
      motionStyle
    ]}>
      <Image source={{ uri: imageUrl }} style={portrait.image} accessibilityLabel={`Your avatar, ${mood}`} resizeMode="cover" />
    </Animated.View>;
  }

  return <Animated.View style={motionStyle}>
    <Svg width={size} height={height} viewBox="0 0 120 190" accessibilityLabel={`Progress character, ${mood}`}>
      <Defs>
        <RadialGradient id="progressAura" cx="50%" cy="42%" r="55%">
          <Stop offset="0%" stopColor={AURA[mood]} stopOpacity={0.3} />
          <Stop offset="100%" stopColor={AURA[mood]} stopOpacity={0} />
        </RadialGradient>
      </Defs>

      <Ellipse cx={60} cy={80} rx={62} ry={70} fill="url(#progressAura)" />
      <Flourish mood={mood} />

      {/* legs and shoes */}
      <Path d="M50 150 L46 182" stroke={TROUSER} strokeWidth={11} strokeLinecap="round" />
      <Path d="M70 150 L74 182" stroke={TROUSER} strokeWidth={11} strokeLinecap="round" />
      <Ellipse cx={44} cy={184} rx={9} ry={4.5} fill="#EEF1F5" />
      <Ellipse cx={76} cy={184} rx={9} ry={4.5} fill="#EEF1F5" />

      {/* torso */}
      <Path d="M42 96 q18 -8 36 0 l4 56 q-22 7 -44 0z" fill={SHIRT} />
      <Arms mood={mood} />

      {/* neck and head */}
      <Rect x={54} y={78} width={12} height={14} rx={5} fill={SKIN_SHADE} />
      <Ellipse cx={60} cy={50} rx={30} ry={31} fill={SKIN} />
      <Path d="M30 44 q4 -30 30 -30 q26 0 30 30 q-8 -14 -30 -14 q-22 0 -30 14z" fill={HAIR} />
      <Circle cx={30} cy={52} r={5} fill={SKIN_SHADE} />
      <Circle cx={90} cy={52} r={5} fill={SKIN_SHADE} />
      <Face mood={mood} blinking={blinking} />
    </Svg>
  </Animated.View>;
}

const portrait = StyleSheet.create({
  frame: { overflow: "hidden", borderWidth: 3, backgroundColor: colors.wash },
  image: { width: "100%", height: "100%" }
});

const ClosedEyes = () => <G>
  <Path d="M40 47 q6 5 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
  <Path d="M68 47 q6 5 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
</G>;

function Face({ mood, blinking = false }: { mood: ProgressMood; blinking?: boolean }) {
  if (mood === "thriving") {
    return <G>
      <Path d="M40 46 q6 -7 12 0" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M68 46 q6 -7 12 0" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M46 62 q14 18 28 0 q-14 7 -28 0z" fill={INK} />
    </G>;
  }
  if (mood === "resting") {
    return <G>
      <ClosedEyes />
      <Path d="M52 62 q8 5 16 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
    </G>;
  }

  const eyeY = mood === "slipping" ? 47 : 46;
  const mouth = mood === "good"
    ? "M48 60 q12 14 24 0"
    : mood === "steady"
      ? "M50 62 q10 6 20 0"
      : "M51 64 q9 -4 18 0"; // slipping: a soft, concerned curve — not a frown

  return <G>
    {blinking ? <ClosedEyes /> : <G>
      <Ellipse cx={46} cy={eyeY} rx={4.3} ry={4.8} fill={INK} />
      <Ellipse cx={74} cy={eyeY} rx={4.3} ry={4.8} fill={INK} />
      <Circle cx={47.5} cy={eyeY - 1.7} r={1.4} fill="#FFFFFF" />
      <Circle cx={75.5} cy={eyeY - 1.7} r={1.4} fill="#FFFFFF" />
    </G>}
    {mood === "slipping" ? <G>
      <Path d="M38 38 q8 -3 15 1" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <Path d="M82 38 q-8 -3 -15 1" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    </G> : null}
    <Path d={mouth} stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />
  </G>;
}

function Arms({ mood }: { mood: ProgressMood }) {
  if (mood === "thriving") {
    return <G>
      <Path d="M40 108 L16 74" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
      <Path d="M80 108 L104 74" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
    </G>;
  }
  if (mood === "good") {
    return <G>
      <Path d="M40 108 L18 122" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
      <Path d="M80 108 L100 96" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
      <Circle cx={103} cy={92} r={7} fill={SKIN} />
      <Path d="M103 88 L103 82" stroke={SKIN} strokeWidth={5} strokeLinecap="round" />
    </G>;
  }
  return <G>
    <Path d="M40 108 L26 132" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
    <Path d="M80 108 L94 132" stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
  </G>;
}

function Flourish({ mood }: { mood: ProgressMood }) {
  if (mood === "thriving") {
    return <G fill={colors.gold}>
      <Path d="M14 20 l2.6 6.2 6.2 2.6 -6.2 2.6 -2.6 6.2 -2.6 -6.2 -6.2 -2.6 6.2 -2.6z" />
      <Path d="M106 34 l2 4.8 4.8 2 -4.8 2 -2 4.8 -2 -4.8 -4.8 -2 4.8 -2z" />
    </G>;
  }
  if (mood === "resting") {
    return <G>
      <SvgText x={92} y={26} fontSize={16} fontWeight="700" fill="#9AA6A6">z</SvgText>
      <SvgText x={104} y={15} fontSize={11} fontWeight="700" fill="#B3BDBD">z</SvgText>
    </G>;
  }
  return null;
}
