import { WALL_CM } from "@/config/posters";

/**
 * Floor, skirting, a 2 m sofa and a plant in front of the poster wall, drawn
 * in wall centimetres (the same scale as the posters) so sizes can be judged.
 */
export function Room({ dark }: { dark: boolean }) {
  const { width: W, height: H, floor, sofaWidth: w, sofaHeight: h } = WALL_CM;
  const F = H - floor;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 z-[4] size-full">
      <rect x={0} y={F} width={W} height={floor} fill={dark ? "#5B4636" : "#D7B48E"} />
      <rect x={0} y={F} width={W} height={floor * 0.35} fill={dark ? "#3A3448" : "#FBF7F2"} />
      <rect x={0} y={F + floor * 0.35} width={W} height={0.6} fill="#000" opacity={0.12} />
      {/* sofa */}
      <g transform={`translate(${(W - w) / 2} ${F - h})`}>
        <ellipse cx={w / 2} cy={h + 1} rx={w * 0.52} ry={3} fill="#000" opacity={0.15} />
        <rect x={8} y={4} width={w - 16} height={46} rx={10} fill="#2F3AD6" />
        <rect x={14} y={10} width={(w - 28) / 2 - 2} height={34} rx={8} fill="#3D4BFF" />
        <rect x={w / 2 + 2} y={10} width={(w - 28) / 2 - 2} height={34} rx={8} fill="#3D4BFF" />
        <rect x={6} y={40} width={w - 12} height={26} rx={7} fill="#4654FF" />
        <rect x={0} y={28} width={18} height={44} rx={8} fill="#2F3AD6" />
        <rect x={w - 18} y={28} width={18} height={44} rx={8} fill="#2F3AD6" />
        <rect x={0} y={64} width={w} height={8} rx={3} fill="#2733B8" />
        <rect x={12} y={72} width={5} height={h - 72} fill="#2B1140" />
        <rect x={w - 17} y={72} width={5} height={h - 72} fill="#2B1140" />
        <rect x={26} y={24} width={30} height={26} rx={8} fill="#FF8DBE" transform="rotate(-8 41 37)" />
      </g>
      {/* plant */}
      <g transform={`translate(${W - 42} ${F})`}>
        <path d="M14-8C-6-40 2-78 8-92C12-60 18-30 14-8Z" fill="#2FBF71" />
        <path d="M16-8C24-44 44-66 52-70C44-46 34-24 18-6Z" fill="#26A862" />
        <path d="M14-10C2-30-14-44-20-46C-14-28-2-14 12-6Z" fill="#38C97B" />
        <path d="M2-30h28l-4 30H6Z" fill="#FF4F9A" />
        <rect x={0} y={-34} width={32} height={6} rx={2} fill="#E0307D" />
      </g>
    </svg>
  );
}
