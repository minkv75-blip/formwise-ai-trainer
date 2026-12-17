import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

// The one list both tab layouts map over.
export const tabs: AppTab[] = [
  { name: "index", title: "Hoje", sf: { default: "dumbbell", selected: "dumbbell.fill" }, md: "fitness_center", web: "fitness_center" },
  { name: "ficha", title: "Ficha", sf: { default: "list.bullet.clipboard", selected: "list.bullet.clipboard.fill" }, md: "assignment", web: "assignment" },
  { name: "evolucao", title: "Evolução", sf: { default: "chart.line.uptrend.xyaxis", selected: "chart.line.uptrend.xyaxis" }, md: "monitoring", web: "monitoring" },
  { name: "personal", title: "Personal", sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" }, md: "forum", web: "forum" },
];

export const accent = "#c6f432";
export const accentTint = "#3a4714";
