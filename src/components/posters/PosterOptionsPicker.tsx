"use client";

import { useId } from "react";
import { POSTER_FRAMES, POSTER_SIZES } from "@/config/posters";
import { formatPrice } from "@/lib/format";
import type { PosterOptions } from "@/lib/types";

type Choice = Pick<PosterOptions, "size" | "frame" | "landscape">;

/** Size (with its price), frame and which way up: shared by the wall, the picture sheet and product pages. */
export function PosterOptionsPicker({
  value,
  onChange,
  compact,
}: {
  value: Choice;
  onChange: (next: Choice) => void;
  /** Tighter spacing for side panels */
  compact?: boolean;
}) {
  const id = useId();
  const gap = compact ? "mt-3" : "mt-7";
  const chip = compact ? chipSmall : chipBase;
  const legend = compact ? "text-sm font-semibold" : "font-semibold";
  return (
    <div>
      <fieldset>
        <legend className={legend}>Size</legend>
        <div className={`${compact ? "mt-1.5 gap-1.5" : "mt-2 gap-2"} flex flex-wrap`}>
          {POSTER_SIZES.map((s) => (
            <label key={s.id} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-size`}
                className="peer sr-only"
                checked={value.size === s.id}
                onChange={() => onChange({ ...value, size: s.id })}
              />
              <span className={chip}>
                <span className="tabular-nums">
                  {value.landscape ? `${s.h}×${s.w}` : `${s.w}×${s.h}`} cm
                </span>
                <span className="text-sm font-medium tabular-nums opacity-75">{formatPrice(s.price)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={gap}>
        <legend className={legend}>Frame</legend>
        <div className={`${compact ? "mt-1.5 gap-1.5" : "mt-2 gap-2"} flex flex-wrap`}>
          {POSTER_FRAMES.map((f) => (
            <label key={f.id} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-frame`}
                className="peer sr-only"
                checked={value.frame === f.id}
                onChange={() => onChange({ ...value, frame: f.id })}
              />
              <span className={chip}>
                <span
                  aria-hidden
                  className="size-5 rounded-[5px] ring-2 ring-grape/25"
                  style={
                    f.color
                      ? { background: "#fff", boxShadow: `inset 0 0 0 4px ${f.color}` }
                      : { background: "repeating-linear-gradient(45deg,#fff 0 3px,#f2e8ee 3px 6px)" }
                  }
                />
                {f.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={gap}>
        <legend className={legend}>Hang it</legend>
        <div className={`${compact ? "mt-1.5 gap-1.5" : "mt-2 gap-2"} flex flex-wrap`}>
          {([false, true] as const).map((landscape) => (
            <label key={String(landscape)} className="cursor-pointer">
              <input
                type="radio"
                name={`${id}-turn`}
                className="peer sr-only"
                checked={!!value.landscape === landscape}
                onChange={() => onChange({ ...value, landscape })}
              />
              <span className={chip}>
                <span aria-hidden className={`rounded-[3px] border-2 border-current ${landscape ? "h-3.5 w-5" : "h-5 w-3.5"}`} />
                {landscape ? "Sideways" : "Upright"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

const chipBase =
  "flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-semibold ring-2 ring-grape/15 transition-colors peer-checked:bg-grape peer-checked:text-milk peer-checked:ring-grape peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-grape hover:ring-grape/40";
const chipSmall = chipBase.replace("min-h-11", "min-h-9").replace("px-4", "px-3 text-sm");
