import { WALL_CM, type RoomId } from "@/config/posters";

/**
 * Floor, skirting and furniture in front of the poster wall, drawn in wall
 * centimetres (the same scale as the posters) so sizes can be judged.
 */
export function Room({ room, dark }: { room: RoomId; dark: boolean }) {
  const { width: W, height: H, floor } = WALL_CM;
  const F = H - floor;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 z-[4] size-full">
      <rect x={0} y={F} width={W} height={floor} fill={dark ? "#5B4636" : "#D7B48E"} />
      <rect x={0} y={F} width={W} height={floor * 0.35} fill={dark ? "#3A3448" : "#FBF7F2"} />
      <rect x={0} y={F + floor * 0.35} width={W} height={0.6} fill="#000" opacity={0.12} />
      {room === "living" && <Living F={F} W={W} />}
      {room === "bedroom" && <Bedroom F={F} W={W} />}
      {room === "office" && <Office F={F} W={W} />}
    </svg>
  );
}

const Shadow = ({ cx, y, rx }: { cx: number; y: number; rx: number }) => (
  <ellipse cx={cx} cy={y + 1} rx={rx} ry={3} fill="#000" opacity={0.15} />
);

function Plant({ x, F }: { x: number; F: number }) {
  return (
    <g transform={`translate(${x} ${F})`}>
      <path d="M14-8C-6-40 2-78 8-92C12-60 18-30 14-8Z" fill="#2FBF71" />
      <path d="M16-8C24-44 44-66 52-70C44-46 34-24 18-6Z" fill="#26A862" />
      <path d="M14-10C2-30-14-44-20-46C-14-28-2-14 12-6Z" fill="#38C97B" />
      <path d="M2-30h28l-4 30H6Z" fill="#FF4F9A" />
      <rect x={0} y={-34} width={32} height={6} rx={2} fill="#E0307D" />
    </g>
  );
}

/** A 2 m sofa, 82 cm tall, and a plant. */
function Living({ F, W }: { F: number; W: number }) {
  const w = 200;
  const h = 82;
  return (
    <>
      <g transform={`translate(${(W - w) / 2} ${F - h})`}>
        <Shadow cx={w / 2} y={h} rx={w * 0.52} />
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
      <Plant x={W - 42} F={F} />
    </>
  );
}

/** A 160 cm bed with its headboard against the wall, and two bedside tables with a lamp. */
function Bedroom({ F, W }: { F: number; W: number }) {
  const bw = 160;
  const bx = (W - bw) / 2;
  const table = (x: number, lamp: boolean) => (
    <g transform={`translate(${x} ${F - 52})`}>
      <Shadow cx={21} y={52} rx={24} />
      <rect width={42} height={44} rx={4} fill="#E8B878" />
      <rect x={3} y={18} width={36} height={1.5} fill="#000" opacity={0.15} />
      <circle cx={21} cy={10} r={1.6} fill="#2B1140" opacity={0.5} />
      <circle cx={21} cy={30} r={1.6} fill="#2B1140" opacity={0.5} />
      <rect x={5} y={44} width={4} height={8} fill="#2B1140" />
      <rect x={33} y={44} width={4} height={8} fill="#2B1140" />
      {lamp && (
        <g>
          <rect x={18} y={-22} width={6} height={22} fill="#FFE15A" />
          <path d="M7-22h28l-6-22H13Z" fill="#FF8DBE" />
        </g>
      )}
      {!lamp && <rect x={10} y={-12} width={20} height={12} rx={2} fill="#3D4BFF" />}
    </g>
  );
  return (
    <>
      {/* headboard */}
      <path d={`M${bx - 6} ${F}V${F - 98}q0-12 12-12h${bw - 12}q12 0 12 12V${F}Z`} fill="#9C6ADE" />
      <rect x={bx + 6} y={F - 98} width={bw - 12} height={44} rx={8} fill="#B48AEB" />
      {/* pillows, duvet and base */}
      <rect x={bx + 14} y={F - 70} width={58} height={20} rx={9} fill="#FFFFFF" />
      <rect x={bx + bw - 72} y={F - 70} width={58} height={20} rx={9} fill="#FFFFFF" />
      <rect x={bx - 4} y={F - 56} width={bw + 8} height={34} rx={8} fill="#FF8DBE" />
      <rect x={bx - 4} y={F - 56} width={bw + 8} height={9} rx={4} fill="#FFD1E4" />
      <rect x={bx} y={F - 22} width={bw} height={14} rx={3} fill="#6B3FA8" />
      <rect x={bx + 6} y={F - 8} width={5} height={8} fill="#2B1140" />
      <rect x={bx + bw - 11} y={F - 8} width={5} height={8} fill="#2B1140" />
      <Shadow cx={W / 2} y={F - 1} rx={bw * 0.55} />
      {table(bx - 54, true)}
      {table(bx + bw + 12, false)}
    </>
  );
}

/** A 140 cm desk with a screen, a chair and a plant. */
function Office({ F, W }: { F: number; W: number }) {
  const dw = 140;
  const dx = (W - dw) / 2;
  const top = F - 75;
  return (
    <>
      <Plant x={18} F={F} />
      {/* screen */}
      <rect x={W / 2 - 4} y={top - 14} width={8} height={14} fill="#2B1140" />
      <rect x={W / 2 - 14} y={top - 3} width={28} height={3} rx={1} fill="#2B1140" />
      <rect x={W / 2 - 32} y={top - 48} width={64} height={36} rx={3} fill="#2B1140" />
      <rect x={W / 2 - 29} y={top - 45} width={58} height={30} rx={2} fill="#3D4BFF" />
      <path d={`M${W / 2 - 29} ${top - 45}h30l-30 22Z`} fill="#FFFFFF" opacity={0.15} />
      {/* desk lamp and mug */}
      <path d={`M${dx + 14} ${top}h14l-7-4Z`} fill="#2B1140" />
      <path d={`M${dx + 21} ${top - 4}l8-26l14 6`} stroke="#2B1140" strokeWidth={2.5} fill="none" />
      <path d={`M${dx + 38} ${top - 26}l14 4l-6 10Z`} fill="#FFE15A" />
      <rect x={dx + dw - 30} y={top - 10} width={9} height={10} rx={2} fill="#FF4F9A" />
      {/* desk */}
      <Shadow cx={W / 2} y={F - 1} rx={dw * 0.55} />
      <rect x={dx} y={top} width={dw} height={5} rx={1.5} fill="#E8B878" />
      <rect x={dx + 4} y={top + 5} width={4} height={70} fill="#2B1140" />
      <rect x={dx + dw - 8} y={top + 5} width={4} height={70} fill="#2B1140" />
      <rect x={dx + dw - 46} y={top + 5} width={38} height={26} rx={2} fill="#F0C890" />
      <rect x={dx + dw - 32} y={top + 16} width={10} height={2} rx={1} fill="#2B1140" opacity={0.5} />
      {/* chair */}
      <rect x={W / 2 - 22} y={top + 2} width={44} height={36} rx={10} fill="#FF4F9A" />
      <rect x={W / 2 - 25} y={top + 38} width={50} height={9} rx={4} fill="#E0307D" />
      <rect x={W / 2 - 2} y={top + 47} width={4} height={18} fill="#2B1140" />
      <path d={`M${W / 2 - 22} ${F - 5}L${W / 2} ${top + 64}L${W / 2 + 22} ${F - 5}`} stroke="#2B1140" strokeWidth={3} fill="none" />
      <circle cx={W / 2 - 22} cy={F - 3} r={3} fill="#2B1140" />
      <circle cx={W / 2 + 22} cy={F - 3} r={3} fill="#2B1140" />
    </>
  );
}
