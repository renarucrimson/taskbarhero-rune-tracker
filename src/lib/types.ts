export type Category = "Chests" | "Combat" | "Cube" | "EXP" | "Gold" | "Hero" | "Offline" | "Slots";

export interface RuneNode {
  id: number;
  name: string;
  stat: string;
  desc: string;
  category: Category | string;
  maxLvl: number;
  totalCost: number;
  val: number;
  x: number;
  y: number;
  levels?: { level: number; value: string | null; cost: number }[];
}

export type Language = 'de' | 'en' | 'es' | 'fr' | 'id' | 'ja' | 'ko' | 'pl' | 'pt' | 'ru' | 'th' | 'tl' | 'tr' | 'vi' | 'zh';
export type Theme = 'dark' | 'light';
