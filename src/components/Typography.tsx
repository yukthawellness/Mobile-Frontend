import React, { forwardRef } from "react";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  StyleProp,
  StyleSheet,
  TextStyle,
  TextProps,
  TextInputProps
} from "react-native";
import { fonts, typography } from "../theme";

function fontFor(style: StyleProp<TextStyle>) {
  const weight = StyleSheet.flatten(style)?.fontWeight;
  if (weight === "bold" || Number(weight) >= 700) return fonts.heading;
  if (Number(weight) >= 600) return fonts.title;
  if (Number(weight) >= 500) return fonts.caption;
  return fonts.body;
}

export const Text = forwardRef<NativeText, TextProps>(function Text({ style, ...props }, ref) {
  const resolvedStyle = StyleSheet.flatten(style);
  return <NativeText ref={ref} {...props} style={[typography, { fontFamily: resolvedStyle?.fontFamily ?? fontFor(style) }, style]} />;
});

export const TextInput = forwardRef<NativeTextInput, TextInputProps>(function TextInput({ style, ...props }, ref) {
  const resolvedStyle = StyleSheet.flatten(style);
  return <NativeTextInput ref={ref} {...props} style={[typography, { fontFamily: resolvedStyle?.fontFamily ?? fontFor(style) }, style]} />;
});
