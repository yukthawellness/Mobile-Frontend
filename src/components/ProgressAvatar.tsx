import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";
import { colors } from "../theme";

export type ProgressMood = "thriving" | "good" | "steady" | "slipping" | "resting";

/**
 * Likeness palette and features.
 *
 * Hand-drawn to resemble the demo account's reference photo — heavy black rectangular
 * glasses, full dark beard, thick wavy hair, patterned off-white shirt. Retune here rather
 * than in the paths below; nothing else in this file assumes particular colours.
 */
const SKIN = "#B57C51";
const SKIN_SHADE = "#A06B44";
const HAIR = "#171210";
const BEARD = "#1D1714";
const FRAME = "#14100E";
const LENS = "#DDE6EC";
const EYE = "#241A14";
const SHIRT = "#EAE4D8";
const SHIRT_INK = "#2C2A28";
const TROUSER = "#243447";
const MOUTH = "#6E2F2C";
const TEETH = "#FFFFFF";
const INK = colors.text;

const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE === "true";

/**
 * Illustrated figures for the demo account, bundled so the offline demo build shows a real
 * caricature with no server, API key or consent flow.
 *
 * These are one specific person's likeness, so they are gated behind demo mode and must never
 * become the default character: a real member would otherwise open the app and find a
 * stranger on their dashboard. "thriving" is absent — its source had an office scene baked in
 * that could not be keyed out — so that mood falls through to the drawn character.
 */
const DEMO_FIGURES: Partial<Record<ProgressMood, number>> = {
  good: require("../../assets/avatar/good.png"),
  steady: require("../../assets/avatar/steady.png"),
  slipping: require("../../assets/avatar/slipping.png"),
  resting: require("../../assets/avatar/resting.png")
};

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
 * Two forms share one component: this drawn character, and a caricature generated from the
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

  // A member's own generated caricature is a square head-and-shoulders portrait, so it is
  // framed as a circular bust rather than a full figure.
  if (imageUrl) {
    return <Animated.View style={[
      portrait.frame,
      { width: size, height: size, borderRadius: size / 2, borderColor: AURA[mood] },
      motionStyle
    ]}>
      <Image source={{ uri: imageUrl }} style={portrait.image} accessibilityLabel={`Your avatar, ${mood}`} resizeMode="cover" />
    </Animated.View>;
  }

  const demoFigure = DEMO_MODE ? DEMO_FIGURES[mood] : undefined;
  if (demoFigure) {
    return <Animated.View style={[{ width: size, height }, motionStyle]}>
      <Svg width={size} height={height} viewBox="0 0 120 190" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="progressAuraFigure" cx="50%" cy="42%" r="55%">
            <Stop offset="0%" stopColor={AURA[mood]} stopOpacity={0.3} />
            <Stop offset="100%" stopColor={AURA[mood]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={60} cy={80} rx={62} ry={70} fill="url(#progressAuraFigure)" />
      </Svg>
      <Image
        source={demoFigure}
        style={{ width: size, height }}
        resizeMode="contain"
        accessibilityLabel={`Your avatar, ${mood}`}
      />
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
      <Path d="M50 152 L46 182" stroke={TROUSER} strokeWidth={11} strokeLinecap="round" />
      <Path d="M70 152 L74 182" stroke={TROUSER} strokeWidth={11} strokeLinecap="round" />
      <Ellipse cx={44} cy={184} rx={9} ry={4.5} fill="#EEF1F5" />
      <Ellipse cx={76} cy={184} rx={9} ry={4.5} fill="#EEF1F5" />

      <Torso />
      <Arms mood={mood} />

      {/* neck */}
      <Rect x={54} y={80} width={12} height={16} rx={5} fill={SKIN_SHADE} />

      {/* head, ears, then the features that carry the likeness */}
      <Ellipse cx={60} cy={52} rx={29} ry={31} fill={SKIN} />
      <Circle cx={31} cy={54} r={4.6} fill={SKIN_SHADE} />
      <Circle cx={89} cy={54} r={4.6} fill={SKIN_SHADE} />
      <Beard />
      <Face mood={mood} blinking={blinking} />
      <Glasses />
      <Hair />
    </Svg>
  </Animated.View>;
}

const portrait = StyleSheet.create({
  frame: { overflow: "hidden", borderWidth: 3, backgroundColor: colors.wash },
  image: { width: "100%", height: "100%" }
});

/** Off-white shirt with the crackle print from the reference, kept sparse so it reads at 126px. */
function Torso() {
  return <G>
    <Path d="M41 98 q19 -9 38 0 l4 56 q-23 7 -46 0z" fill={SHIRT} />
    <G stroke={SHIRT_INK} strokeWidth={0.9} strokeLinecap="round" fill="none" opacity={0.75}>
      <Path d="M48 106 l5 7 -3 6" />
      <Path d="M69 104 l-4 8 4 5" />
      <Path d="M45 124 l7 4 -2 7" />
      <Path d="M72 122 l-6 6 3 6" />
      <Path d="M58 132 l5 6 -4 6" />
      <Path d="M50 142 l6 3" />
      <Path d="M67 140 l-5 4" />
    </G>
    {/* open collar: a shadowed neck opening under a plain V, not overlapping lapels */}
    <Path d="M53 97 q7 11 14 0 q-7 6 -14 0z" fill={SKIN_SHADE} />
    <Path d="M52 97 L60 109 L68 97" fill="none" stroke={SHIRT_INK} strokeWidth={1.3} strokeLinejoin="round" strokeLinecap="round" />
  </G>;
}

/** Full beard around the jaw plus a moustache; the lips sit on top of this. */
function Beard() {
  return <G fill={BEARD}>
    <Path d="M32 55 q0 15 8 22 q20 13 40 0 q8 -7 8 -22 q-9 12 -28 12 q-19 0 -28 -12z" />
    <Path d="M47 63 q13 -6 26 0 q-5 7 -13 7 q-8 0 -13 -7z" />
  </G>;
}

/** Heavy black rectangular frames — the strongest single cue in the reference. */
function Glasses() {
  return <G>
    <Rect x={33} y={38} width={26} height={21} rx={5} fill={LENS} fillOpacity={0.12} stroke={FRAME} strokeWidth={3} />
    <Rect x={61} y={38} width={26} height={21} rx={5} fill={LENS} fillOpacity={0.12} stroke={FRAME} strokeWidth={3} />
    <Path d="M59 46 q1 -2 2 0" stroke={FRAME} strokeWidth={2.6} fill="none" strokeLinecap="round" />
    <Path d="M33 44 L28 49" stroke={FRAME} strokeWidth={2.4} strokeLinecap="round" />
    <Path d="M87 44 L92 49" stroke={FRAME} strokeWidth={2.4} strokeLinecap="round" />
  </G>;
}

/** Thick, high, slightly wavy hair with volume at the sides. */
function Hair() {
  return <G fill={HAIR}>
    <Path d="M30 48 C 28 19, 41 10, 60 10 C 79 10, 92 19, 90 48 C 87 34, 83 28, 74 25 C 61 21, 44 25, 37 33 C 33 37, 31 42, 30 48 Z" />
    <Path d="M36 30 q10 -9 24 -8 q-13 4 -20 11z" opacity={0.55} />
  </G>;
}

const ClosedEyes = () => <G>
  <Path d="M40 48 q6 5 12 0" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
  <Path d="M68 48 q6 5 12 0" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
</G>;

const OpenEyes = ({ y }: { y: number }) => <G>
  <Ellipse cx={46} cy={y} rx={4.8} ry={5.2} fill={EYE} />
  <Ellipse cx={74} cy={y} rx={4.8} ry={5.2} fill={EYE} />
  <Circle cx={47.6} cy={y - 1.8} r={1.6} fill="#FFFFFF" />
  <Circle cx={75.6} cy={y - 1.8} r={1.6} fill="#FFFFFF" />
</G>;

function Face({ mood, blinking = false }: { mood: ProgressMood; blinking?: boolean }) {
  if (mood === "thriving") {
    return <G>
      <Path d="M40 47 q6 -6 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M68 47 q6 -6 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      {/* open, delighted smile showing teeth, sitting inside the beard */}
      <Path d="M47 68 q13 14 26 0 q-13 6 -26 0z" fill={MOUTH} />
      <Path d="M49 68 q11 5 22 0 q-11 4 -22 0z" fill={TEETH} />
    </G>;
  }

  if (mood === "resting") {
    return <G>
      <ClosedEyes />
      <Path d="M53 71 q7 5 14 0" stroke={MOUTH} strokeWidth={3.2} fill="none" strokeLinecap="round" />
    </G>;
  }

  const eyeY = mood === "slipping" ? 49 : 48;
  const mouth = mood === "good"
    ? "M48 69 q12 11 24 0"
    : mood === "steady"
      ? "M51 70 q9 6 18 0"
      : "M51 72 q9 -4 18 0"; // slipping: a soft, concerned curve — not a frown

  return <G>
    {blinking ? <ClosedEyes /> : <OpenEyes y={eyeY} />}
    {mood === "slipping" ? <G>
      <Path d="M38 33 q8 -3 15 1" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d="M82 33 q-8 -3 -15 1" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    </G> : null}
    <Path d={mouth} stroke={MOUTH} strokeWidth={3.4} fill="none" strokeLinecap="round" />
  </G>;
}

function Arms({ mood }: { mood: ProgressMood }) {
  const sleeve = { stroke: SHIRT, strokeWidth: 10, strokeLinecap: "round" as const };
  if (mood === "thriving") {
    return <G>
      <Path d="M41 110 L17 76" {...sleeve} />
      <Path d="M79 110 L103 76" {...sleeve} />
      <Circle cx={16} cy={74} r={5} fill={SKIN} />
      <Circle cx={104} cy={74} r={5} fill={SKIN} />
    </G>;
  }
  if (mood === "good") {
    return <G>
      <Path d="M41 110 L19 124" {...sleeve} />
      <Path d="M79 110 L99 98" {...sleeve} />
      <Circle cx={18} cy={126} r={5} fill={SKIN} />
      <Circle cx={102} cy={94} r={6.5} fill={SKIN} />
      <Path d="M102 90 L102 84" stroke={SKIN} strokeWidth={4.6} strokeLinecap="round" />
    </G>;
  }
  return <G>
    <Path d="M41 110 L27 134" {...sleeve} />
    <Path d="M79 110 L93 134" {...sleeve} />
    <Circle cx={26} cy={136} r={5} fill={SKIN} />
    <Circle cx={94} cy={136} r={5} fill={SKIN} />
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
