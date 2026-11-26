"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useReducer, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { useCatalog } from "@/components/catalog/CatalogProvider";
import { DEFAULT_POSTER, MAX_WALL_POSTERS, POSTER_FROM_PRICE, WALL_CM, WALL_PAINTS } from "@/config/posters";
import { SAMPLE_POSTERS } from "@/data/sample-posters";
import { CUSTOM_POSTER } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { luminance } from "@/lib/color";
import { formatPrice } from "@/lib/format";
import { landscapeFor, posterFrame, posterPrice, sizeLabel } from "@/lib/posters";
import type { Product } from "@/lib/types";
import {
  arrange,
  clampOnWall,
  DEFAULT_WALL,
  freeSpot,
  nearestFree,
  newWallId,
  outerCm,
  overlapsAny,
  readWall,
  slide,
  wallExtent,
  writeWall,
  type WallItem,
} from "@/lib/wall";
import { PosterArt } from "./PosterArt";
import { PosterOptionsPicker } from "./PosterOptionsPicker";
import { Room } from "./Room";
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

type Tab = "designs" | "poster" | "wall";

/**
 * The poster wall, all on one screen: the wall (drawn to scale above a 2 m
 * sofa, with the arrangement's total width and height always marked) beside
 * a panel to pick designs, change the selected poster and paint the wall,
 * with the total price and "Add all to bag" always in view. Posters are
 * dragged around and can touch but never overlap.
 */
export function PosterWall({ page = false }: { page?: boolean }) {
  const { byCategory } = useCatalog();
  const { add, open: openBag } = useCart();
  const reduce = useReducedMotion();
  const live = byCategory("poster");
  // Illustrated samples until the first real poster is published
  const designs = live.length ? live : SAMPLE_POSTERS;
  const usingSamples = !live.length;

  const [{ items, paint, hydrated, storageFull }, dispatch] = useReducer(wallReducer, {
    items: [],
    ...DEFAULT_WALL,
    hydrated: false,
    storageFull: false,
  });
  const setItems = (update: (list: WallItem[]) => WallItem[]) => dispatch({ type: "items", update });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("designs");
  const [sheet, setSheet] = useState<{ open: boolean; editId: string | null }>({ open: false, editId: null });
  const [tidying, setTidying] = useState(false);
  const [blockedId, setBlockedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [added, setAdded] = useState(0);
  const wallRef = useRef<HTMLDivElement>(null);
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
      dispatch({ type: "hydrate", ...saved, items: saved.items.filter((i) => productFor(i.slug)) });
    } else {
      const starters = designs.slice(0, 3).map((p, k): WallItem => ({
        id: newWallId(),
        slug: p.slug,
        size: k === 0 ? "50x70" : "30x40",
        frame: k === 1 ? "white" : "black",
        landscape: landscapeFor(p.images[0]),
        // Biggest in the middle
        x: [1, 0, 2][k],
        y: 0.3,
      }));
      dispatch({ type: "hydrate", items: arrange(starters), ...DEFAULT_WALL });
    }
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

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(t);
  }, [notice]);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const selectedProduct = selected ? productFor(selected.slug) : undefined;
  const dark = luminance(paint) < 0.3;
  const extent = wallExtent(items);
  const full = items.length >= MAX_WALL_POSTERS;

  const orderable = items.filter((i) => !productFor(i.slug)?.sample);
  const total = orderable.reduce((n, i) => n + posterPrice(i.size), 0);
  const samplesOnWall = items.length - orderable.length;

  /** Changes a poster's size, frame or turn; it moves aside if it would now cover another one. */
  const reshape = (id: string, patch: Partial<WallItem>) => {
    const current = items.find((i) => i.id === id);
    if (!current) return;
    const others = items.filter((i) => i.id !== id);
    let next = { ...current, ...patch };
    next = { ...next, ...clampOnWall(next, next.x, next.y) };
    if (overlapsAny(next, others)) {
      const spot = nearestFree(next, others, next.x, next.y);
      if (!spot) {
        setNotice(`There's no room for ${sizeLabel(next)} here. Move or remove a poster first.`);
        return;
      }
      next = { ...next, ...spot };
    }
    setItems((list) => list.map((i) => (i.id === id ? next : i)));
  };

  const hang = (item: Omit<WallItem, "id" | "x" | "y">) => {
    if (full) {
      setNotice(`Your wall is full (${MAX_WALL_POSTERS} posters). Remove one to hang another.`);
      return;
    }
    const spot = freeSpot(item, items);
    if (!spot) {
      setNotice("There's no free space left on the wall. Make a poster smaller or remove one.");
      return;
    }
    const id = newWallId();
    setItems((list) => [...list, { ...item, id, ...spot }]);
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
    if (sheet.editId) reshape(sheet.editId, { ...p });
    else hang({ slug: CUSTOM_POSTER.slug, ...p });
    setSheet({ open: false, editId: null });
  };

  const addAllToBag = () => {
    orderable.forEach((i) =>
      add(
        {
          slug: i.slug,
          quantity: 1,
          poster: { size: i.size, frame: i.frame, ...(i.landscape ? { landscape: true } : {}), ...(i.image ? { image: i.image } : {}) },
        },
        { openDrawer: false },
      ),
    );
    setAdded(orderable.length);
    openBag();
  };

  // ── Dragging ──────────────────────────────────────────────────
  const moveTo = (item: WallItem, x: number, y: number) => {
    const others = items.filter((i) => i.id !== item.id);
    const r = slide(item, others, x, y);
    setBlockedId(r.blocked ? item.id : null);
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, x: r.x, y: r.y } : i)));
  };
  const onPointerDown = (e: PointerEvent<HTMLButtonElement>, item: WallItem) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: item.id, px: e.clientX, py: e.clientY, x: item.x, y: item.y };
    setSelectedId(item.id);
    setTab("poster");
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>, item: WallItem) => {
    const d = drag.current;
    const rect = wallRef.current?.getBoundingClientRect();
    if (!d || d.id !== item.id || !rect) return;
    moveTo(item, d.x + (e.clientX - d.px) / rect.width, d.y + (e.clientY - d.py) / rect.height);
  };
  const endDrag = () => {
    drag.current = null;
    setTimeout(() => setBlockedId(null), 500);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, item: WallItem) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      moveTo(item, item.x + moves[e.key][0], item.y + moves[e.key][1]);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove(item.id);
    }
  };

  const Heading = page ? "h1" : "h2";
  const editing = sheet.editId ? items.find((i) => i.id === sheet.editId) : null;

  return (
    <section
      id="posters"
      aria-labelledby="posters-title"
      className="flex h-dvh min-h-[640px] flex-col bg-mint pt-[var(--header-h)] text-grape"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[1400px] flex-1 flex-col gap-3 px-4 pt-3 pb-4 md:px-8 md:pb-6">
        {/* Title, and the arrangement's size */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <div className="flex items-baseline gap-4">
            <Heading id="posters-title" className="font-display text-[clamp(2rem,4.5vw,3.6rem)] leading-none">
              Posters
            </Heading>
            <p className="hidden text-sm font-semibold opacity-80 sm:block">
              Hang them before you buy · from {formatPrice(POSTER_FROM_PRICE)}
            </p>
          </div>
          <p className="text-sm font-semibold" aria-live="polite">
            {extent ? (
              <>
                Your wall design: <span className="tabular-nums">{cm(extent.width)} wide × {cm(extent.height)} tall</span>
              </>
            ) : (
              "Your wall is empty"
            )}
          </p>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-1 lg:gap-5">
          {/* The wall: as big as fits, keeping its real proportions */}
          <div className="grid min-h-0 place-items-center lg:[container-type:size]">
            <div
              ref={wallRef}
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) setSelectedId(null);
              }}
              className="relative w-full overflow-hidden rounded-[22px] shadow-[0_5px_0_rgb(43_17_64/0.15)] ring-2 ring-grape/15 select-none lg:w-[min(100cqw,calc(100cqh*320/210))]"
              style={{
                aspectRatio: `${WALL_CM.width} / ${WALL_CM.height}`,
                background: `radial-gradient(120% 80% at 50% 0%, rgb(255 255 255 / ${dark ? 0.08 : 0.35}), transparent 60%), ${paint}`,
              }}
            >
              <Room dark={dark} />
              {extent && <Dimensions extent={extent} dark={dark} />}

              {items.map((item) => {
                const product = productFor(item.slug);
                if (!product) return null;
                const { w } = outerCm(item);
                const isSelected = item.id === selectedId;
                const blocked = item.id === blockedId;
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
                      onPointerMove={(e) => onPointerMove(e, item)}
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
                        className="block h-auto w-full drop-shadow-[0_5px_5px_rgb(20_10_30/0.28)]"
                      />
                      {isSelected && (
                        <span
                          aria-hidden
                          className={`pointer-events-none absolute -inset-[4px] rounded-md border-2 ${blocked ? "border-solid border-gum-deep" : "border-dashed border-gum"}`}
                        />
                      )}
                    </motion.button>
                    {blocked && (
                      <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 rounded-full bg-gum-deep px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-milk shadow">
                        Side by side, not on top
                      </span>
                    )}
                  </div>
                );
              })}

              {hydrated && items.length === 0 && (
                <p className={`pointer-events-none absolute inset-x-0 top-[22%] px-4 text-center font-semibold ${dark ? "text-milk/70" : "opacity-60"}`}>
                  Your wall is empty. Pick a design to hang it.
                </p>
              )}
              <p className={`pointer-events-none absolute bottom-[1.2%] left-[2%] z-[5] text-[10px] font-semibold md:text-xs ${dark ? "text-milk/70" : "opacity-55"}`}>
                Drawn to scale
              </p>
              <AnimatePresence>
                {notice && (
                  <motion.p
                    role="status"
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 12, opacity: 0 }}
                    className="absolute inset-x-3 bottom-[9%] z-[6] mx-auto w-fit max-w-[95%] rounded-2xl bg-grape px-4 py-2 text-center text-sm font-semibold text-milk shadow-lg"
                  >
                    {notice}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Panel: designs / the selected poster / the wall paint, then the total */}
          <div className="flex min-h-0 flex-col overflow-hidden rounded-[22px] bg-white ring-2 ring-grape/10">
            <div role="tablist" aria-label="Poster wall" className="flex gap-1 border-b-2 border-grape/10 p-1.5">
              {(
                [
                  ["designs", "Designs"],
                  ["poster", selected ? "This poster" : "Poster"],
                  ["wall", "Wall"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`wall-tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls="wall-panel"
                  onClick={() => setTab(id)}
                  className="min-h-10 flex-1 rounded-xl px-2 text-sm font-semibold transition-colors aria-selected:bg-grape aria-selected:text-milk hover:bg-grape/10 aria-selected:hover:bg-grape"
                >
                  {label}
                </button>
              ))}
            </div>

            <div id="wall-panel" role="tabpanel" aria-labelledby={`wall-tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 md:p-4">
              {tab === "designs" && (
                <div>
                  <p className="mb-3 text-sm font-medium opacity-75">
                    {usingSamples
                      ? "Tap a design to hang it. These are samples to try the wall; our posters are coming soon."
                      : "Tap a design to hang it, then drag it where you like."}
                  </p>
                  <ul className="grid grid-cols-3 gap-2.5">
                    <li>
                      <DesignCard
                        name="Your design"
                        note="Your picture"
                        onClick={() => setSheet({ open: true, editId: null })}
                      >
                        <PosterArt options={{ size: "30x40", frame: "none" }} blank className="h-full w-auto drop-shadow-[0_3px_4px_rgb(20_10_30/0.18)]" />
                      </DesignCard>
                    </li>
                    {designs.map((p) => (
                      <li key={p.slug}>
                        <DesignCard name={p.name} note={usingSamples ? "Sample" : `from ${formatPrice(POSTER_FROM_PRICE)}`} onClick={() => hangDesign(p)}>
                          <PosterArt
                            options={{ ...DEFAULT_POSTER, landscape: landscapeFor(p.images[0]) }}
                            product={p}
                            className="max-h-full w-full drop-shadow-[0_3px_4px_rgb(20_10_30/0.25)]"
                          />
                        </DesignCard>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {tab === "poster" &&
                (selected && selectedProduct ? (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display min-w-0 text-xl leading-tight">{selectedProduct.name}</h3>
                      <p className="shrink-0 font-semibold tabular-nums">{formatPrice(posterPrice(selected.size))}</p>
                    </div>
                    {selectedProduct.sample && (
                      <p className="mt-2 rounded-xl bg-butter/70 px-3 py-1.5 text-xs font-medium">
                        A sample to try the wall, not for sale. Upload your own picture to order today.
                      </p>
                    )}
                    <div className="mt-3">
                      <PosterOptionsPicker
                        compact
                        value={selected}
                        onChange={(o) => reshape(selected.id, { size: o.size, frame: o.frame, landscape: !!o.landscape })}
                      />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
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
                      <button type="button" className={smallBtn} onClick={() => hang({ ...selected })}>
                        Duplicate
                      </button>
                      <button type="button" className={`${smallBtn} text-gum-deep`} onClick={() => remove(selected.id)}>
                        Remove
                      </button>
                    </div>
                    <p className="mt-3 text-xs opacity-65">Posters can sit side by side, touching, but never on top of each other.</p>
                  </div>
                ) : (
                  <div className="grid h-full place-items-center px-4 text-center">
                    <p className="font-medium opacity-75">Tap a poster on the wall to change its size, frame or picture, or drag it to move it.</p>
                  </div>
                ))}

              {tab === "wall" && (
                <div>
                  <h3 className="text-sm font-semibold">Wall colour</h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {WALL_PAINTS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={paint.toUpperCase() === c.hex.toUpperCase()}
                        aria-label={c.label}
                        title={c.label}
                        onClick={() => dispatch({ type: "paint", paint: c.hex })}
                        className="grid size-10 place-items-center rounded-full"
                      >
                        <span
                          className={`block size-8 rounded-full ring-2 transition-transform ${
                            paint.toUpperCase() === c.hex.toUpperCase() ? "scale-110 ring-grape ring-offset-2" : "ring-grape/20"
                          }`}
                          style={{ background: c.hex }}
                        />
                      </button>
                    ))}
                    <label className="relative grid size-10 cursor-pointer place-items-center rounded-full" title="Any colour">
                      <span
                        className={`grid size-8 place-items-center rounded-full text-lg font-bold ring-2 ${
                          WALL_PAINTS.some((c) => c.hex.toUpperCase() === paint.toUpperCase()) ? "ring-grape/20" : "scale-110 ring-grape ring-offset-2"
                        }`}
                        style={{ background: "conic-gradient(#ff4f9a, #ffe15a, #9af0c8, #3d4bff, #9c6ade, #ff4f9a)" }}
                      >
                        <span className="grid size-5 place-items-center rounded-full bg-white text-sm leading-none">+</span>
                      </span>
                      <input
                        type="color"
                        value={paint.toLowerCase()}
                        onChange={(e) => dispatch({ type: "paint", paint: e.target.value.toUpperCase() })}
                        aria-label="Pick any wall colour"
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>

                  <h3 className="mt-5 text-sm font-semibold">Arrange</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={tidy} disabled={items.length < 2} className={smallBtn}>
                      Line them up
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setItems(() => []);
                        setSelectedId(null);
                      }}
                      disabled={!items.length}
                      className={smallBtn}
                    >
                      Clear the wall
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Always in view: what the wall costs and the button to buy it */}
            <div className="bg-grape p-3 text-milk md:p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {orderable.length} {orderable.length === 1 ? "poster" : "posters"} ·{" "}
                    <span className="font-display text-xl tabular-nums">{formatPrice(total)}</span>
                  </p>
                  {samplesOnWall > 0 && (
                    <p className="text-xs leading-snug opacity-75">
                      {samplesOnWall} {samplesOnWall === 1 ? "sample isn't" : "samples aren't"} for sale
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={addAllToBag}
                  disabled={!orderable.length}
                  className="btn min-h-12 shrink-0 px-5 [--btn-bg:var(--color-gum)]"
                >
                  {added ? `Added ${added}!` : orderable.length > 1 ? "Add all to bag" : "Add to bag"}
                  <span className="wink-eye" aria-hidden />
                </button>
              </div>
              <span className="sr-only" aria-live="polite">
                {added ? `${added} posters added to your bag` : ""}
              </span>
              {storageFull && (
                <p className="mt-2 text-xs opacity-80">Your browser is out of room, so this wall won&apos;t be saved for next time. Add it to your bag to keep it.</p>
              )}
            </div>
          </div>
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
  "inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-semibold ring-2 ring-grape/20 transition hover:ring-grape/50 disabled:opacity-40";

function DesignCard({ name, note, onClick, children }: { name: string; note: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="group block w-full text-left">
      <span className="grid aspect-[4/5] place-items-center rounded-2xl bg-milk p-3 ring-2 ring-grape/10 transition group-hover:ring-grape/40">
        <span className="grid size-full place-items-center transition-transform duration-300 ease-[var(--ease-gum)] group-hover:-rotate-3">
          {children}
        </span>
      </span>
      <span className="mt-1 block truncate text-sm font-semibold leading-tight">{name}</span>
      <span className="block truncate text-xs opacity-65">{note}</span>
    </button>
  );
}

const cm = (v: number) => `${Math.round(v)} cm`;

/**
 * Measuring lines for the whole arrangement, frames included: the width from
 * the leftmost poster to the rightmost one, and the height from the highest
 * to the lowest. Drawn just outside the posters, on whichever side has room.
 */
function Dimensions({ extent, dark }: { extent: NonNullable<ReturnType<typeof wallExtent>>; dark: boolean }) {
  const { width: W, height: H, floor } = WALL_CM;
  const pctX = (v: number) => `${(v / W) * 100}%`;
  const pctY = (v: number) => `${(v / H) * 100}%`;
  const ink = dark ? "border-milk/80 text-milk" : "border-grape/70 text-grape";
  const pill = `rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums whitespace-nowrap md:text-xs ${dark ? "bg-grape text-milk" : "bg-white text-grape"} shadow-sm`;
  // Above the posters when there's room, otherwise just below them
  const lineY = extent.top > 9 ? extent.top - 5 : Math.min(extent.bottom + 5, H - floor - 2);
  // Left of the posters when there's room, otherwise just right of them
  const lineX = extent.left > 12 ? extent.left - 6 : Math.min(extent.right + 6, W - 2);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
      {/* width */}
      <div
        className={`absolute flex -translate-y-1/2 items-center justify-center border-x-2 ${ink}`}
        style={{ left: pctX(extent.left), width: pctX(extent.width), top: pctY(lineY), height: 10 }}
      >
        <span className={`absolute inset-x-0 top-1/2 border-t-[1.5px] border-dashed ${ink}`} />
        <span className={`relative ${pill}`}>{cm(extent.width)}</span>
      </div>
      {/* height */}
      <div
        className={`absolute flex -translate-x-1/2 items-center justify-center border-y-2 ${ink}`}
        style={{ top: pctY(extent.top), height: pctY(extent.height), left: pctX(lineX), width: 10 }}
      >
        <span className={`absolute inset-y-0 left-1/2 border-l-[1.5px] border-dashed ${ink}`} />
        <span className={`relative ${pill}`}>{cm(extent.height)}</span>
      </div>
    </div>
  );
}
