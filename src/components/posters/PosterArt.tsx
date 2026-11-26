"use client";

import { useId } from "react";
import { ArtFill } from "@/components/art/ArtFill";
import { FRAME_CM } from "@/config/posters";
import { posterDims, posterFrame } from "@/lib/posters";
import type { PosterOptions, Product } from "@/lib/types";

/**
 * A poster drawn to scale: the design fills the print (cropped to the size's
 * shape, like the print will be) inside a black or white frame, or bare.
 * Units are millimetres, so a 30 × 40 poster in a frame is 344 × 444.
 *
 * The design is the product's main photo, a sample's illustrated art, the
 * customer's own picture (`image`), or an empty "Your design" canvas (`blank`).
 */
export function PosterArt({
  options,
  product,
  image,
  blank,
  title,
  className = "",
}: {
  options: Pick<PosterOptions, "size" | "frame" | "landscape">;
  product?: Product;
  image?: { src: string } | null;
  blank?: boolean;
  /** Accessible name; leave out when a nearby label already names the poster */
  title?: string;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { w, h } = posterDims(options);
  const W = w * 10;
  const H = h * 10;
  const frame = posterFrame(options.frame);
  const F = frame.color ? FRAME_CM * 10 : 0;
  const src = image?.src || product?.images[0]?.src || "";
  const dark = options.frame === "black";

  let design;
  if (src) {
    design = <image href={src} width={W} height={H} preserveAspectRatio="xMidYMid slice" />;
  } else if (product?.art) {
    design = <ArtFill art={product.art} w={W} h={H} uid={`pa${uid}`} scale={Math.max(W, H) / 520} />;
  } else if (blank) {
    const s = Math.min(W, H);
    design = (
      <>
        <rect width={W} height={H} fill="#FFFDFB" />
        <rect
          x={s * 0.06}
          y={s * 0.06}
          width={W - s * 0.12}
          height={H - s * 0.12}
          rx={s * 0.04}
          fill="none"
          stroke="#2B1140"
          strokeOpacity={0.35}
          strokeWidth={s * 0.012}
          strokeDasharray={`${s * 0.04} ${s * 0.03}`}
        />
        <g transform={`translate(${W / 2} ${H / 2 - s * 0.08})`} stroke="#FF4F9A" strokeWidth={s * 0.035} strokeLinecap="round">
          <path d={`M0 ${-s * 0.09}V${s * 0.09}M${-s * 0.09} 0H${s * 0.09}`} />
        </g>
        <text
          x={W / 2}
          y={H / 2 + s * 0.14}
          textAnchor="middle"
          fontSize={s * 0.11}
          fill="#2B1140"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Your design
        </text>
      </>
    );
  } else {
    design = <rect width={W} height={H} fill="#EFE7EE" />;
  }

  return (
    <svg
      viewBox={`0 0 ${W + 2 * F} ${H + 2 * F}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
    >
      {F > 0 && (
        <>
          <rect width={W + 2 * F} height={H + 2 * F} rx={3} fill={frame.color!} />
          {/* moulding highlight and the inner lip */}
          <rect
            x={F * 0.2}
            y={F * 0.2}
            width={W + F * 1.6}
            height={H + F * 1.6}
            rx={2}
            fill="none"
            stroke={dark ? "#FFFFFF" : "#2B1140"}
            strokeOpacity={dark ? 0.12 : 0.08}
            strokeWidth={F * 0.12}
          />
        </>
      )}
      <svg x={F} y={F} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        {design}
        {F > 0 && (
          <>
            {/* shadow the frame casts on the print, and a soft glass sheen */}
            <rect width={W} height={H} fill="none" stroke="#000" strokeOpacity={0.18} strokeWidth={F * 0.5} />
            <path d={`M0 0H${W * 0.55}L0 ${H * 0.42}Z`} fill="#FFFFFF" opacity={0.09} />
          </>
        )}
      </svg>
      {F === 0 && <rect width={W} height={H} fill="none" stroke="#2B1140" strokeOpacity={0.12} strokeWidth={2} />}
    </svg>
  );
}
