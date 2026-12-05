import type { ReactNode } from "react";
import type { Template } from "@/lib/birthday";
import { normalizeExtras } from "@/lib/extras";
import SurpriseForm, { SurpriseInitial } from "./SurpriseForm";
import BirthdayForm, { BirthdayInitial } from "./BirthdayForm";
import FlowerForm, { FlowerInitial } from "./FlowerForm";
import type { Gender } from "./GenderPicker";

export interface FormCtx {
  userId: string;
  username: string;
  gender: Gender;
}

/** A row of the surprises table as the edit page selects it. */
type Row = Record<string, unknown> & { extras?: unknown };

/**
 * Which form creates / edits which template. Adding a template = adding one entry here
 * (TypeScript refuses to compile until every template in TEMPLATE_KEYS has one).
 */
export const TEMPLATE_FORMS: Record<Template, { renderNew: (c: FormCtx) => ReactNode; renderEdit: (c: FormCtx, row: Row) => ReactNode }> = {
  love: {
    renderNew: (c) => <SurpriseForm userId={c.userId} username={c.username} senderGender={c.gender} />,
    renderEdit: (c, row) => <SurpriseForm userId={c.userId} username={c.username} senderGender={c.gender} initial={row as unknown as SurpriseInitial} />,
  },
  birthday: {
    renderNew: (c) => <BirthdayForm userId={c.userId} username={c.username} />,
    renderEdit: (c, row) => (
      <BirthdayForm userId={c.userId} username={c.username} initial={{ ...(row as unknown as Omit<BirthdayInitial, "extras">), extras: normalizeExtras(row.extras) }} />
    ),
  },
  flower: {
    renderNew: (c) => <FlowerForm userId={c.userId} username={c.username} />,
    renderEdit: (c, row) => (
      <FlowerForm userId={c.userId} username={c.username} initial={{ ...(row as unknown as Omit<FlowerInitial, "extras">), extras: normalizeExtras(row.extras) }} />
    ),
  },
};
