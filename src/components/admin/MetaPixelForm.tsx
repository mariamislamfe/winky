"use client";

import { useActionState, useState } from "react";
import { saveMetaPixels, type PixelState } from "@/app/admin/actions";

const MAX = 5;

/** Up to five Meta Pixel IDs; the storefront tracks with every one listed. */
export function MetaPixelForm({ ids }: { ids: string[] }) {
  const [state, action, saving] = useActionState<PixelState, FormData>(saveMetaPixels, {});
  const [rows, setRows] = useState(() => (ids.length ? ids : [""]).map((v, i) => ({ key: i, value: v })));
  const [edited, setEdited] = useState(false);
  const [shown, setShown] = useState(state);
  if (shown !== state) {
    setShown(state);
    setEdited(false);
  }
  const input =
    "h-12 w-full max-w-80 rounded-2xl border-2 border-grape/20 bg-white px-4 text-lg tabular-nums outline-none focus:border-grape";

  return (
    <form action={action} onInput={() => setEdited(true)} className="grid gap-6">
      <section className="rounded-[28px] bg-white p-5 ring-2 ring-grape/10 md:p-6">
        <h2 className="font-display text-2xl">Meta Pixel</h2>
        <p className="mt-1 max-w-[60ch] text-sm opacity-70">
          Your Facebook / Instagram Pixel IDs (digits only, from Meta Events Manager). The store sends page views, add to
          bag, checkout and purchases (with the order number and total) to each one. Leave them all empty to turn tracking off.
        </p>
        <ul className="mt-4 grid gap-2">
          {rows.map((row, i) => (
            <li key={row.key} className="flex items-center gap-2">
              <label htmlFor={`pixel-${row.key}`} className="sr-only">
                Pixel ID {i + 1}
              </label>
              <input
                id={`pixel-${row.key}`}
                name="pixel"
                inputMode="numeric"
                autoComplete="off"
                value={row.value}
                onChange={(e) => {
                  const value = e.target.value.replace(/[^\d]/g, "");
                  setRows((r) => r.map((x) => (x.key === row.key ? { ...x, value } : x)));
                }}
                placeholder="1706272377584823"
                className={input}
              />
              <button
                type="button"
                aria-label={`Remove Pixel ID ${i + 1}`}
                onClick={() => {
                  setRows((r) => (r.length > 1 ? r.filter((x) => x.key !== row.key) : [{ key: row.key + 1, value: "" }]));
                  setEdited(true);
                }}
                className="grid size-11 shrink-0 place-items-center rounded-full font-bold ring-2 ring-grape/15 hover:ring-grape/40"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        {rows.length < MAX && (
          <button
            type="button"
            onClick={() => setRows((r) => [...r, { key: Math.max(...r.map((x) => x.key)) + 1, value: "" }])}
            className="mt-3 min-h-11 rounded-full px-4 font-semibold ring-2 ring-grape/20 hover:ring-grape/50"
          >
            + Add another Pixel ID
          </button>
        )}
      </section>

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t-2 border-grape/10 bg-milk/95 px-5 py-4 backdrop-blur-sm">
        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
        {state.error && (
          <p role="alert" className="font-semibold text-gum-deep">
            {state.error}
          </p>
        )}
        {state.saved && !edited && (
          <p role="status" className="font-semibold">
            Saved. The store uses these IDs now.
          </p>
        )}
      </div>
    </form>
  );
}
