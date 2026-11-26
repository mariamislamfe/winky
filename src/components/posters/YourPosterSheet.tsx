"use client";

import { useRef, useState } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { UPLOAD } from "@/config/customization";
import { DEFAULT_POSTER, POSTER_MIN_PPI } from "@/config/posters";
import { formatPrice } from "@/lib/format";
import { prepareUpload, UploadError } from "@/lib/image";
import { landscapeFor, posterPrice, printPpi, sizeLabel } from "@/lib/posters";
import type { PosterOptions, PosterUpload } from "@/lib/types";
import { uploadFile } from "@/lib/upload";
import { PosterArt } from "./PosterArt";
import { PosterOptionsPicker } from "./PosterOptionsPicker";

export type YourPoster = Required<Pick<PosterOptions, "size" | "frame" | "landscape">> & { image: PosterUpload };

/**
 * "Your design": the customer picks a picture, chooses size and frame and
 * hangs it on the wall, all in a side sheet without leaving the page.
 * Opened again from the wall to change the picture later.
 */
export function YourPosterSheet({
  open,
  onClose,
  initial,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  /** Editing a poster that's already on the wall */
  initial?: YourPoster | null;
  onSave: (poster: YourPoster) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} label="Your design" panelClassName="bg-milk text-grape">
      {/* Remounts each time it opens, so it starts from what's on the wall */}
      {open && <SheetBody initial={initial ?? null} onClose={onClose} onSave={onSave} />}
    </Sheet>
  );
}

function SheetBody({ initial, onClose, onSave }: { initial: YourPoster | null; onClose: () => void; onSave: (p: YourPoster) => void }) {
  const [image, setImage] = useState<PosterUpload | null>(initial?.image ?? null);
  const [options, setOptions] = useState({
    size: initial?.size ?? DEFAULT_POSTER.size,
    frame: initial?.frame ?? DEFAULT_POSTER.frame,
    landscape: initial?.landscape ?? false,
  });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const attempt = useRef(0);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    const mine = ++attempt.current;
    setError(null);
    setUploading(true);
    try {
      // Preview first so the customer sees it right away; the original uploads alongside for printing
      const preview = await prepareUpload(file);
      if (mine !== attempt.current) return;
      const next: PosterUpload = { src: preview.src, name: preview.name, width: preview.originalWidth, height: preview.originalHeight };
      setImage(next);
      setOptions((o) => ({ ...o, landscape: landscapeFor(next) }));
      const fileId = await uploadFile("design", file).catch((err: Error) => {
        throw new UploadError(err.message);
      });
      if (mine !== attempt.current) return;
      setImage({ ...next, fileId });
    } catch (err) {
      if (mine !== attempt.current) return;
      setImage(initial?.image ?? null);
      setError(err instanceof UploadError ? err.message : "That picture couldn't be added. Try another one.");
    } finally {
      if (mine === attempt.current) setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const ppi = image ? printPpi(image, options) : Infinity;
  const ready = !!image?.fileId && !uploading;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-4 border-b-2 border-grape/10 px-5 py-4">
        <h2 className="font-display text-3xl">Your design</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-11 place-items-center rounded-full ring-2 ring-grape/15 hover:ring-grape/40"
        >
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <input
          ref={fileRef}
          id="poster-file"
          type="file"
          accept={UPLOAD.accept.join(",")}
          className="sr-only"
          onChange={(e) => pick(e.target.files?.[0])}
        />
        {image ? (
          <div>
            <div className="grid place-items-center rounded-[28px] bg-[#F4EDE4] p-6">
              <PosterArt
                options={options}
                image={image}
                title={`Preview of your ${sizeLabel(options)} poster`}
                className="h-auto max-h-[38vh] w-auto max-w-full drop-shadow-[6px_10px_10px_rgb(43_17_64/0.25)]"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate font-medium opacity-80">
                {uploading ? "Uploading your picture…" : image.name}
              </span>
              <label htmlFor="poster-file" className="min-h-11 cursor-pointer content-center font-semibold underline underline-offset-4">
                Choose a different picture
              </label>
            </div>
          </div>
        ) : (
          <label
            htmlFor="poster-file"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pick(e.dataTransfer.files[0]);
            }}
            className={`grid min-h-64 cursor-pointer place-items-center rounded-[28px] border-2 border-dashed p-6 text-center ${
              dragOver ? "border-gum bg-gum/10" : "border-grape/30 bg-white hover:border-grape/60"
            }`}
          >
            <span>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-gum text-milk">
                <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
              <span className="font-display mt-4 block text-2xl">{uploading ? "Opening your picture…" : "Choose a picture"}</span>
              <span className="mt-1 block text-sm opacity-70">
                {UPLOAD.acceptLabel}, up to {UPLOAD.maxFileMb} MB. A photo, a drawing, anything you love.
              </span>
            </span>
          </label>
        )}

        {error && (
          <p role="alert" className="mt-3 font-semibold text-gum-deep">
            {error}
          </p>
        )}

        <div className="mt-6">
          <PosterOptionsPicker value={options} onChange={(o) => setOptions({ ...o, landscape: !!o.landscape })} compact />
        </div>

        {image && ppi < POSTER_MIN_PPI && (
          <p className="mt-4 rounded-2xl bg-butter/70 px-4 py-3 text-sm font-medium">
            This picture is a little small for {sizeLabel(options)} and may print soft. A smaller size or a bigger file will look sharper.
          </p>
        )}
        <p className="mt-4 text-sm opacity-75">The picture fills the whole poster; edges that don&apos;t fit the shape are trimmed, like the preview.</p>
      </div>

      <div className="border-t-2 border-grape/10 px-5 py-4">
        <button
          type="button"
          className="btn w-full"
          disabled={!ready}
          onClick={() => image && onSave({ ...options, image })}
        >
          {uploading ? "Uploading…" : initial ? "Save changes" : `Hang it on the wall, ${formatPrice(posterPrice(options.size))}`}
          {!uploading && <span className="wink-eye" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
