import { ComponentType } from "react";
import { Droplet, Flame, Flower2, Leaf, Shield, Star } from "lucide-react-native";
import { ProgramIconKey } from "./programContent";

export const programIcons: Record<ProgramIconKey, ComponentType<{ color?: string; size?: number }>> = {
  flower2: Flower2,
  droplet: Droplet,
  flame: Flame,
  shield: Shield,
  star: Star,
  leaf: Leaf
};
