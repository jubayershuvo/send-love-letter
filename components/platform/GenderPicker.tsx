"use client";

export type Gender = "male" | "female";

export default function GenderPicker({
  value,
  onChange,
}: {
  value: Gender | null;
  onChange: (g: Gender) => void;
}) {
  const base = "flex-1 rounded-xl border px-4 py-2.5 font-semibold transition-all cursor-pointer";
  const on = "bg-key-pink text-white border-transparent shadow-md shadow-pink-200";
  const off = "bg-white/90 text-pink-700 border-pink-200 hover:bg-white";
  return (
    <div className="flex gap-3">
      <button type="button" className={`${base} ${value === "female" ? on : off}`} onClick={() => onChange("female")}>
        👩 Female
      </button>
      <button type="button" className={`${base} ${value === "male" ? on : off}`} onClick={() => onChange("male")}>
        👨 Male
      </button>
    </div>
  );
}
