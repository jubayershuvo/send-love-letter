/**
 * One soft colour per template so each manage page is recognisable at a glance.
 * Solid colours only (no gradient utilities), same as the rest of the app.
 * A template without an entry here simply gets the pink default, nothing breaks.
 */
export interface Theme {
  chip: string;
  bar: string;
  text: string;
}

const DEFAULT: Theme = { chip: "bg-pink-100", bar: "border-t-pink-400", text: "text-pink-700" };

const THEME: Record<string, Theme> = {
  love: { chip: "bg-rose-100", bar: "border-t-rose-400", text: "text-rose-700" },
  birthday: { chip: "bg-amber-100", bar: "border-t-amber-400", text: "text-amber-700" },
  flower: { chip: "bg-emerald-100", bar: "border-t-emerald-400", text: "text-emerald-700" },
  music: { chip: "bg-violet-100", bar: "border-t-violet-400", text: "text-violet-700" },
};

export const themeOf = (key: string): Theme => THEME[key] ?? DEFAULT;
