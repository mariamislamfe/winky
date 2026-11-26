"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useCatalog } from "@/components/catalog/CatalogProvider";
import { DEFAULT_POSTER, MAX_WALL_POSTERS, POSTER_FROM_PRICE, WALL_CM, WALL_COLORS } from "@/config/posters";
import { SAMPLE_POSTERS } from "@/data/sample-posters";
import { CUSTOM_POSTER } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { landscapeFor, posterFrame, posterPrice, sizeLabel } from "@/lib/posters";
import type { Product } from "@/lib/types";
import { arrange, clampOnWall, freeSpot, newWallId, outerCm, readWall, writeWall, type WallItem } from "@/lib/wall";
import { PosterArt } from "./PosterArt";
import { PosterOptionsPicker } from "./PosterOptionsPicker";
import { YourPosterSheet, type YourPoster } from "./YourPosterSheet";

type WallView = { items: WallItem[]; paint: string; hydrated: boolean; storageFull: boolean };
type WallAction =
  | { type: "hydrate"; items: WallItem[]; paint: string }
  | { type: "items"; update: (list: WallItem[]) => WallItem[] }
  | { type: "paint"; paint: string }
  | { type: "saved"; ok: boolean };

function wallReducer(state: WallView, action: WallAction): WallView {
  switch (action.type) {
    case "hydrate":
      return { ...state, items: action.items, paint: action.paint, hydrated: true };
    case "items":
      return { ...state, items: action.update(state.items) };
    case "paint":
      return { ...state, paint: action.paint };
    case "saved":
      return state.storageFull === !action.ok ? state : { ...state, storageFull: !action.ok };
  }
}

/**
 * The poster wall: customers hang designs (ours or their own picture) on a
 * wall drawn to scale with a sofa for reference, drag them into place, try
 * sizes and frames, then put the whole wall in the bag.
 */
export function PosterWall({ page = false }: { page?: boolean }) {
  const { byCategory } = useCatalog();
  const { add } = useCart();
  const reduce = useReducedMotion();
  const live = byCategory("poster");
  // Illustrated samples until the first real poster is published
  const designs = live.length ? live : SAMPLE_POSTERS;
  const usingSamples = !live.length;

  const [{ items, paint, hydrated, storageFull }, dispatch] = useReducer(wallReducer, {
    items: [],
    paint: WALL_COLORS[0].id,
    hydrated: false,
    storageFull: false,
  });
  const setItems = (update: (list: WallItem[]) => WallItem[]) => dispatch({ type: "items", update });
  const setPaint = (id: string) => dispatch({ type: "paint", paint: id });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; editId: string | null }>({ open: false, editId: null });
  const [tidying, setTidying] = useState(false);
  const [added, setAdded] = useState(0);
  const wallRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; px: number; py: number; x: number; y: number } | null>(null);

  const productFor = useCallback(
    (slug: string): Product | undefined =>
      slug === CUSTOM_POSTER.slug ? CUSTOM_POSTER : (live.find((p) => p.slug === slug) ?? SAMPLE_POSTERS.find((p) => p.slug === slug)),
    [live],
  );

  // Load the saved wall, or hang a few designs to start from on the first visit
  useEffect(() => {
    const saved = readWall();
    if (saved) {
      dispatch({ type: "hydrate", items: saved.items.filter((i) => productFor(i.slug)), paint: saved.paint });
    } else {
      const starters = designs.slice(0, 3).map((p, k): WallItem => ({
        id: newWallId(),
        slug: p.slug,
        size: k === 0 ? "50x70" : "30x40",
        frame: k === 1 ? "white" : "black",
        landscape: landscapeFor(p.images[0]),
        x: [0.5, 0.3, 0.7][k],
        y: 0.3,
      }));
      // Biggest in the middle
      const order = starters.length === 3 ? [starters[1], starters[0], starters[2]].map((s, k) => ({ ...s, x: k })) : starters;
      dispatch({ type: "hydrate", items: arrange(order), paint: WALL_COLORS[0].id });
    }
    // Start the (wider than a phone) wall scrolled to its middle
    const el = scrollRef.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    // once, after mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hydrated) dispatch({ type: "saved", ok: writeWall({ items, paint }) });
  }, [items, paint, hydrated]);

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(0), 2200);
    return () => clearTimeout(t);
  }, [added]);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const selectedProduct = selected ? productFor(selected.slug) : undefined;
  const wallColor = WALL_COLORS.find((c) => c.id === paint) ?? WALL_COLORS[0];
  const dark = wallColor.id === "night";
  const full = items.length >= MAX_WALL_POSTERS;

  const orderable = items.filter((i) => !productFor(i.slug)?.sample);
  const total = orderable.reduce((n, i) => n + posterPrice(i.size), 0);
  const samplesOnWall = items.length - orderable.length;

  const update = (id: string, patch: Partial<WallItem>) =>
    setItems((list) =>
      list.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, ...patch };
        // A bigger size or a turn can push it past the edge
        return { ...next, ...clampOnWall(next, next.x, next.y) };
      }),
    );

  const hang = (item: Omit<WallItem, "id" | "x" | "y">) => {
    if (full) return;
    const id = newWallId();
    setItems((list) => [...list, { ...item, id, ...freeSpot(item, list) }]);
    setSelectedId(id);
  };

  const hangDesign = (p: Product) =>
    hang({ slug: p.slug, size: DEFAULT_POSTER.size, frame: DEFAULT_POSTER.frame, landscape: landscapeFor(p.images[0]) });

  const remove = (id: string) => {
    setItems((list) => list.filter((i) => i.id !== id));
    setSelectedId(null);
  };

  const tidy = () => {
    setTidying(true);
    setItems((list) => arrange(list));
    setTimeout(() => setTidying(false), 600);
  };

  const saveOwn = (p: YourPoster) => {
    if (sheet.editId) update(sheet.editId, { ...p });
    else hang({ slug: CUSTOM_POSTER.slug, ...p });
    setSheet({ open: false, editId: null });
  };

  const addAllToBag = () => {
    orderable.forEach((i, k) =>
      add(
        {
          slug: i.slug,
          quantity: 1,
          poster: { size: i.size, frame: i.frame, ...(i.landscape ? { landscape: true } : {}), ...(i.image ? { image: i.image } : {}) },
        },
        { openDrawer: k === orderable.length - 1 },
      ),
    );
    setAdded(orderable.length);
  };

  // ── Dragging ──────────────────────────────────────────────────
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, item: WallItem) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: item.id, px: e.clientX, py: e.clientY, x: item.x, y: item.y };
    setSelectedId(item.id);
    // The one you grab comes to the front
    setItems((list) => [...list.filter((i) => i.id !== item.id), item]);
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const rect = wallRef.current?.getBoundingClientRect();
    if (!d || !rect) return;
    const x = d.x + (e.clientX - d.px) / rect.width;
    const y = d.y + (e.clientY - d.py) / rect.height;
    setItems((list) => list.map((i) => (i.id === d.id ? { ...i, ...clampOnWall(i, x, y) } : i)));
  };
  const endDrag = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, item: WallItem) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key];
      update(item.id, { x: item.x + dx, y: item.y + dy });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove(item.id);
    }
  };

  const Heading = page ? "h1" : "h2";
  const editing = sheet.editId ? items.find((i) => i.id === sheet.editId) : null;

  return (
    <section id="posters" aria-labelledby="posters-title" className={`bg-mint text-grape ${page ? "pt-[calc(var(--header-h)+2rem)] pb-16" : "py-16 md:py-20"}`}>
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <Heading id="posters-title" className="font-display text-[clamp(3.4rem,8vw,6.5rem)] leading-[0.82]">
              Posters
            </Heading>
            <p className="mt-4 max-w-[46ch] text-lg font-medium opacity-85">
              Try them on the wall before you buy. Pick designs or upload your own, drag them around, play with sizes and
              frames, then bag the whole wall.
            </p>
          </div>
          <p className="text-lg font-semibold">From {formatPrice(POSTER_FROM_PRICE)}</p>
        </div>

        <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          {/* The wall */}
          <div>
            <div ref={scrollRef} className="-mx-5 overflow-x-auto overscroll-x-contain px-5 pb-2 md:mx-0 md:px-0">
              <div
                ref={wallRef}
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) setSelectedId(null);
                }}
                className="relative w-full min-w-[640px] overflow-hidden rounded-[28px] shadow-[0_6px_0_rgb(43_17_64/0.15)] ring-2 ring-grape/15 select-none"
                style={{
                  aspectRatio: `${WALL_CM.width} / ${WALL_CM.height}`,
                  background: `radial-gradient(120% 80% at 50% 0%, rgb(255 255 255 / ${dark ? 0.08 : 0.35}), transparent 60%), ${wallColor.hex}`,
                  transition: "background-color .4s",
                }}
              >
                <Room dark={dark} />

                {items.map((item) => {
                  const product = productFor(item.slug);
                  if (!product) return null;
                  const { w } = outerCm(item);
                  const isSelected = item.id === selectedId;
                  return (
                    <div
                      key={item.id}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 ${isSelected ? "z-[3]" : "z-[2]"} ${
                        tidying ? "transition-[left,top] duration-500 ease-[var(--ease-snap)]" : ""
                      }`}
                      style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%`, width: `${(w / WALL_CM.width) * 100}%` }}
                    >
                      <motion.button
                        type="button"
                        initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 26 }}
                        onPointerDown={(e) => onPointerDown(e, item)}
                        onPointerMove={onPointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        onKeyDown={(e) => onKeyDown(e, item)}
                        onFocus={() => setSelectedId(item.id)}
                        aria-label={`${product.name}, ${sizeLabel(item)}, ${posterFrame(item.frame).label.toLowerCase()}. Drag or use the arrow keys to move it.`}
                        aria-pressed={isSelected}
                        className="relative block w-full cursor-grab touch-none rounded-[3px] outline-none active:cursor-grabbing"
                      >
                        <PosterArt
                          options={item}
                          product={product}
                          image={item.image}
                          className="block h-auto w-full drop-shadow-[0_6px_6px_rgb(20_10_30/0.28)]"
                        />
                        {isSelected && (
                          <span aria-hidden className="pointer-events-none absolute -inset-[6px] rounded-md border-2 border-dashed border-gum" />
                        )}
                      </motion.button>
                    </div>
                  );
                })}

                {hydrated && items.length === 0 && (
                  <p className="pointer-events-none absolute inset-x-0 top-[22%] text-center text-lg font-semibold opacity-60">
                    Your wall is empty. Pick a design below to hang it.
                  </p>
                )}
                <p className={`pointer-events-none absolute bottom-[1.5%] left-[2%] z-[4] text-xs font-semibold ${dark ? "text-milk/70" : "opacity-55"}`}>
                  Drawn to scale: the sofa is 2 m wide
                </p>
              </div>
            </div>

            {/* Paint */}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold">Wall colour</span>
              {WALL_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={paint === c.id}
                  aria-label={c.label}
                  title={c.label}
                  onClick={() => setPaint(c.id)}
                  className="grid size-11 place-items-center rounded-full"
                >
                  <span
                    className={`block size-8 rounded-full ring-2 transition-transform ${paint === c.id ? "scale-110 ring-grape ring-offset-2 ring-offset-mint" : "ring-grape/20"}`}
                    style={{ background: c.hex }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Selected poster + the wall's total */}
          <div className="grid gap-4">
            <div className="rounded-[28px] bg-white p-5 ring-2 ring-grape/10">
              {selected && selectedProduct ? (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold opacity-70">On your wall</p>
                      <h3 className="font-display mt-0.5 text-2xl leading-tight">{selectedProduct.name}</h3>
                    </div>
                    <p className="shrink-0 text-xl font-semibold tabular-nums">{formatPrice(posterPrice(selected.size))}</p>
                  </div>
                  {selectedProduct.sample && (
                    <p className="mt-2 rounded-2xl bg-butter/70 px-3 py-2 text-sm font-medium">
                      A sample to try the wall. Our poster designs are on the way; upload your own to order today.
                    </p>
                  )}
                  <div className="mt-4">
                    <PosterOptionsPicker
                      compact
                      value={selected}
                      onChange={(o) => update(selected.id, { size: o.size, frame: o.frame, landscape: !!o.landscape })}
                    />
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {selected.image && (
                      <button type="button" className={smallBtn} onClick={() => setSheet({ open: true, editId: selected.id })}>
                        Change picture
                      </button>
                    )}
                    {!selectedProduct.customOnly && !selectedProduct.sample && (
                      <Link href={`/shop/${selectedProduct.slug}`} className={smallBtn}>
                        View design
                      </Link>
                    )}
                    <button type="button" className={smallBtn} onClick={() => hang({ ...selected })} disabled={full}>
                      Duplicate
                    </button>
                    <button type="button" className={`${smallBtn} text-gum-deep`} onClick={() => remove(selected.id)}>
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <h3 className="font-display text-2xl">Make it your wall</h3>
                  <ol className="mt-3 grid gap-2 font-medium">
                    {["Pick designs below, or upload your own.", "Drag them around the wall.", "Tap one to change its size and frame."].map(
                      (step, i) => (
                        <li key={step} className="flex items-center gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-grape text-sm font-bold text-milk">{i + 1}</span>
                          {step}
                        </li>
                      ),
                    )}
                  </ol>
                </div>
              )}
            </div>

            <div className="rounded-[28px] bg-grape p-5 text-milk">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-semibold">
                  {orderable.length} {orderable.length === 1 ? "poster" : "posters"}
                </p>
                <p className="font-display text-3xl tabular-nums">{formatPrice(total)}</p>
              </div>
              {samplesOnWall > 0 && (
                <p className="mt-1 text-sm opacity-75">
                  {samplesOnWall} sample {samplesOnWall === 1 ? "design isn't" : "designs aren't"} counted: samples are for trying the wall.
                </p>
              )}
              <button
                type="button"
                onClick={addAllToBag}
                disabled={!orderable.length}
                className="btn mt-4 w-full [--btn-bg:var(--color-gum)]"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={added ? "added" : "idle"}
                    initial={{ y: 22, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -22, opacity: 0 }}
                    className="inline-flex items-center gap-2"
                  >
                    {added ? `Added ${added} to your bag` : orderable.length > 1 ? "Add the wall to my bag" : "Add to bag"}
                    <span className="wink-eye" aria-hidden />
                  </motion.span>
                </AnimatePresence>
              </button>
              <span className="sr-only" aria-live="polite">
                {added ? `${added} posters added to your bag` : ""}
              </span>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={tidy} disabled={items.length < 2} className={`${smallBtn} text-milk ring-milk/30 hover:ring-milk/70`}>
                  Line them up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setItems(() => []);
                    setSelectedId(null);
                  }}
                  disabled={!items.length}
                  className={`${smallBtn} text-milk ring-milk/30 hover:ring-milk/70`}
                >
                  Clear the wall
                </button>
              </div>
              {storageFull && (
                <p className="mt-3 text-sm opacity-80">Your browser is out of room, so this wall won&apos;t be saved for next time. Add it to your bag to keep it.</p>
              )}
            </div>
          </div>
        </div>

        {/* Designs to hang */}
        <div className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-display text-3xl">Pick a design</h3>
            {full && <p className="font-semibold">Your wall is full: remove one to hang another.</p>}
            {usingSamples && <p className="text-sm font-medium opacity-75">Sample designs for now. Our posters are coming soon.</p>}
          </div>
          <ul className="-mx-5 mt-4 flex snap-x gap-4 overflow-x-auto px-5 pt-1 pb-4 md:mx-0 md:px-0">
            <li className="w-40 shrink-0 snap-start md:w-44">
              <button
                type="button"
                disabled={full}
                onClick={() => setSheet({ open: true, editId: null })}
                className="group block w-full text-left"
              >
                <span className="grid aspect-[4/5] place-items-center rounded-[24px] bg-white/70 p-5 ring-2 ring-grape/15 transition group-hover:ring-grape/50">
                  <PosterArt options={{ size: "30x40", frame: "none" }} blank className="h-full w-auto drop-shadow-[0_4px_6px_rgb(20_10_30/0.18)] transition-transform duration-300 ease-[var(--ease-gum)] group-hover:-rotate-3" />
                </span>
                <span className="mt-2 block font-semibold">Your design</span>
                <span className="block text-sm opacity-70">Upload any picture</span>
              </button>
            </li>
            {designs.map((p) => (
              <li key={p.slug} className="w-40 shrink-0 snap-start md:w-44">
                <button type="button" disabled={full} onClick={() => hangDesign(p)} className="group block w-full text-left">
                  <span className="grid aspect-[4/5] place-items-center rounded-[24px] bg-white/70 p-5 ring-2 ring-grape/15 transition group-hover:ring-grape/50">
                    <PosterArt
                      options={{ ...DEFAULT_POSTER, landscape: landscapeFor(p.images[0]) }}
                      product={p}
                      className="max-h-full w-full drop-shadow-[0_4px_6px_rgb(20_10_30/0.25)] transition-transform duration-300 ease-[var(--ease-gum)] group-hover:-rotate-3"
                    />
                  </span>
                  <span className="mt-2 block truncate font-semibold">{p.name}</span>
                  <span className="block text-sm opacity-70">Hang it on the wall</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <YourPosterSheet
        open={sheet.open}
        onClose={() => setSheet({ open: false, editId: null })}
        initial={editing?.image ? { size: editing.size, frame: editing.frame, landscape: editing.landscape, image: editing.image } : null}
        onSave={saveOwn}
      />
    </section>
  );
}

const smallBtn =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ring-2 ring-grape/20 transition hover:ring-grape/50 disabled:opacity-40";

/** Floor, skirting, sofa and a plant, in wall centimetres so posters can be judged against them. */
function Room({ dark }: { dark: boolean }) {
  const { width: W, height: H, floor, sofaWidth, sofaHeight } = WALL_CM;
  const sx = (W - sofaWidth) / 2;
  const sy = H - floor - sofaHeight;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-0 z-[4] size-full">
      {/* floor and skirting */}
      <rect x={0} y={H - floor} width={W} height={floor} fill={dark ? "#5B4636" : "#D7B48E"} />
      <rect x={0} y={H - floor} width={W} height={floor * 0.35} fill={dark ? "#3A3448" : "#FBF7F2"} />
      <rect x={0} y={H - floor + floor * 0.35} width={W} height={0.6} fill="#000" opacity={0.12} />
      {/* sofa */}
      <g transform={`translate(${sx} ${sy})`}>
        <ellipse cx={sofaWidth / 2} cy={sofaHeight + 1} rx={sofaWidth * 0.52} ry={3} fill="#000" opacity={0.15} />
        <rect x={8} y={4} width={sofaWidth - 16} height={46} rx={10} fill="#2F3AD6" />
        <rect x={14} y={10} width={(sofaWidth - 28) / 2 - 2} height={34} rx={8} fill="#3D4BFF" />
        <rect x={sofaWidth / 2 + 2} y={10} width={(sofaWidth - 28) / 2 - 2} height={34} rx={8} fill="#3D4BFF" />
        <rect x={6} y={40} width={sofaWidth - 12} height={26} rx={7} fill="#4654FF" />
        <rect x={0} y={28} width={18} height={44} rx={8} fill="#2F3AD6" />
        <rect x={sofaWidth - 18} y={28} width={18} height={44} rx={8} fill="#2F3AD6" />
        <rect x={0} y={64} width={sofaWidth} height={8} rx={3} fill="#2733B8" />
        <rect x={12} y={72} width={5} height={sofaHeight - 72} fill="#2B1140" />
        <rect x={sofaWidth - 17} y={72} width={5} height={sofaHeight - 72} fill="#2B1140" />
        {/* cushion */}
        <rect x={26} y={24} width={30} height={26} rx={8} fill="#FF8DBE" transform="rotate(-8 41 37)" />
      </g>
      {/* plant */}
      <g transform={`translate(${W - 42} ${H - floor})`}>
        <path d="M14-8C-6-40 2-78 8-92C12-60 18-30 14-8Z" fill="#2FBF71" />
        <path d="M16-8C24-44 44-66 52-70C44-46 34-24 18-6Z" fill="#26A862" />
        <path d="M14-10C2-30-14-44-20-46C-14-28-2-14 12-6Z" fill="#38C97B" />
        <path d="M2-30h28l-4 30H6Z" fill="#FF4F9A" />
        <rect x={0} y={-34} width={32} height={6} rx={2} fill="#E0307D" />
      </g>
    </svg>
  );
}
