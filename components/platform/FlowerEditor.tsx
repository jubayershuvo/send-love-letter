"use client";

import { useEffect, useState } from "react";
import { config } from "@/data/config";
import { INPUT } from "./ui";

export interface EditableFlower {
  text: string;
  /** Saved photo URL (null = none) */
  photo: string | null;
  /** Newly picked photo, uploaded on save */
  file: File | null;
}

export const defaultFlowers = (): EditableFlower[] =>
  config.bouquet.notes.slice(0, 6).map((n) => ({ text: n.text, photo: null, file: null }));

function FlowerPhoto({ flower, onPick, onClear }: { flower: EditableFlower; onPick: (f: File) => void; onClear: () => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const src = preview || flower.photo;

  return (
    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <label className="cursor-pointer">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Flower photo" className="h-24 w-24 rounded-2xl object-cover border-2 border-pink-200 shadow" />
        ) : (
          <span className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-pink-300 bg-pink-50 text-pink-400 text-xs text-center">
            <span className="text-2xl">📷</span>
            Add photo
          </span>
        )}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setPreview(URL.createObjectURL(file));
            onPick(file);
          }}
        />
      </label>
      {src && (
        <button
          type="button"
          className="text-xs text-pink-500 underline cursor-pointer"
          onClick={() => {
            setPreview(null);
            onClear();
          }}
        >
          Remove
        </button>
      )}
    </div>
  );
}

export default function FlowerEditor({
  flowers,
  onChange,
}: {
  flowers: EditableFlower[];
  onChange: (next: EditableFlower[]) => void;
}) {
  const update = (i: number, patch: Partial<EditableFlower>) =>
    onChange(flowers.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));

  return (
    <div className="mt-4">
      <p className="text-sm text-pink-600">
        Each of the 6 tulips opens a note. Give every flower its own line and (optionally) a photo. Left empty, the default
        line / sticker is used.
      </p>
      <ul className="mt-4 space-y-3">
        {flowers.map((f, i) => (
          <li key={i} className="rounded-2xl border border-pink-100 bg-white/90 p-3 flex items-start gap-3">
            <FlowerPhoto
              flower={f}
              onPick={(file) => update(i, { file })}
              onClear={() => update(i, { file: null, photo: null })}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-pink-800">🌷 Flower {i + 1}</span>
                <button
                  type="button"
                  className="text-xs text-pink-500 underline cursor-pointer"
                  onClick={() => update(i, { text: config.bouquet.notes[i]?.text ?? "" })}
                >
                  Default line
                </button>
              </div>
              <textarea
                className={`${INPUT} mt-1 min-h-[84px] text-sm`}
                value={f.text}
                maxLength={200}
                onChange={(e) => update(i, { text: e.target.value })}
                placeholder="Write a line for this flower…"
              />
              <p className="text-right text-[11px] text-pink-400">{f.text.length}/200</p>
            </div>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-3 text-xs text-pink-500 underline cursor-pointer"
        onClick={() => onChange(defaultFlowers())}
      >
        Reset all flowers to default
      </button>
    </div>
  );
}
