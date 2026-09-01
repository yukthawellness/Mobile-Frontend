import React from "react";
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

/**
 * The progress character.
 *
 * Face and arms are the only things that change between moods; the body is shared. The head
 * group is deliberately self-contained so a caricature generated from the member's photo can
 * replace it later without touching the pose, the aura or anything that positions them.
 *
 * Low moods are concerned and warm, never disappointed: a member logging little is often a
 * member whose condition is flaring, and the character must not read as scolding them.
 */
export function ProgressAvatar({ mood = "good", size = 150 }: { mood?: ProgressMood; size?: number }) {
  const height = Math.round(size * (190 / 120));

  return <Svg width={size} height={height} viewBox="0 0 120 190" accessibilityLabel={`Progress character, ${mood}`}>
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
    <Face mood={mood} />
  </Svg>;
}

function Face({ mood }: { mood: ProgressMood }) {
  if (mood === "thriving") {
    return <G>
      <Path d="M40 46 q6 -7 12 0" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M68 46 q6 -7 12 0" stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M46 62 q14 18 28 0 q-14 7 -28 0z" fill={INK} />
    </G>;
  }
  if (mood === "resting") {
    return <G>
      <Path d="M40 47 q6 5 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M68 47 q6 5 12 0" stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />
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
    <Ellipse cx={46} cy={eyeY} rx={4.3} ry={4.8} fill={INK} />
    <Ellipse cx={74} cy={eyeY} rx={4.3} ry={4.8} fill={INK} />
    <Circle cx={47.5} cy={eyeY - 1.7} r={1.4} fill="#FFFFFF" />
    <Circle cx={75.5} cy={eyeY - 1.7} r={1.4} fill="#FFFFFF" />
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
