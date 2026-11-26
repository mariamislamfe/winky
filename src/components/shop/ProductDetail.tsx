"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, ViewTransition } from "react";
import { ProductVisual } from "@/components/art/ProductVisual";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Price } from "@/components/shop/Price";
import { PosterOptionsPicker } from "@/components/posters/PosterOptionsPicker";
import { DEFAULT_POSTER } from "@/config/posters";
import { modelSurcharge } from "@/config/pricing";
import { CATEGORY_LABEL, comingSoon, wasPrice } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { descriptionFor, modelsFor } from "@/lib/models";
import { productParams, track } from "@/lib/pixel";
import { landscapeFor, posterPrice } from "@/lib/posters";
import type { PosterOptions, Product } from "@/lib/types";
import { hangOnSavedWall } from "@/lib/wall";
import { AddToBagButton } from "./AddToBagButton";
import { ModelPicker } from "./ModelPicker";

export function ProductDetail({ product }: { product: Product }) {
  const reduce = useReducedMotion();
  const [photo, setPhoto] = useState(0);
  const models = modelsFor(product);
  const [model, setModel] = useState<string>(models.length === 1 ? models[0] : "");
  const [qty, setQty] = useState(1);
  const [showModelHint, setShowModelHint] = useState(false);
  const router = useRouter();
  const isCase = product.category === "case";
  const isPoster = product.category === "poster";
  const [poster, setPoster] = useState<PosterOptions>(() => ({ ...DEFAULT_POSTER, landscape: landscapeFor(product.images[0]) }));
  const soon = comingSoon(product.category);
  const was = wasPrice(product.category, false, model);
  const price = isPoster ? posterPrice(poster.size) : product.price + (isCase ? modelSurcharge(model) : 0);
  const needsModel = isCase;
  const description = descriptionFor(product);

  useEffect(() => {
    track("ViewContent", productParams(product));
    // once per product page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug]);

  return (
    <div className="mx-auto grid max-w-[1400px] gap-10 px-5 pt-[calc(var(--header-h)+2rem)] pb-16 md:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-[calc(var(--header-h)+3rem)]">
      {/* Gallery */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div
          className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-[40px] md:aspect-square"
          style={{ background: product.stage }}
        >
          <span aria-hidden className="absolute aspect-square w-[72%] rounded-full bg-white/25" />
          <ViewTransition name={`art-${product.slug}`} share="art-morph" default="none">
            <div className="absolute inset-[10%] flex items-center justify-center">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={photo}
                  initial={reduce ? false : { opacity: 0, scale: 0.92, rotate: -2 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={reduce ? undefined : { opacity: 0, scale: 1.04, transition: { duration: 0.12 } }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="flex size-full items-center justify-center"
                >
                  {isPoster && photo > 0 ? (
                    // Extra poster photos (in a room, close-ups) show as they are
                    <Image
                      src={product.images[photo].src}
                      alt={product.images[photo].alt || product.name}
                      width={product.images[photo].width}
                      height={product.images[photo].height}
                      sizes="(min-width: 1024px) 50vw, 90vw"
                      className="max-h-full w-auto rounded-[1.25rem] object-contain"
                    />
                  ) : (
                  <ProductVisual
                    product={product}
                    image={photo}
                    poster={isPoster ? poster : undefined}
                    priority
                    sizes="(min-width: 1024px) 50vw, 90vw"
                    className="size-full drop-shadow-[14px_16px_0_rgb(43_17_64/0.2)]"
                  />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </ViewTransition>
        </div>
        {product.images.length > 1 && (
          <div role="group" aria-label="Product photos" className="mt-4 flex flex-wrap gap-2">
            {product.images.map((img, i) => (
              <button
                key={img.src}
                type="button"
                aria-pressed={photo === i}
                aria-label={`Photo ${i + 1} of ${product.images.length}`}
                onClick={() => setPhoto(i)}
                className="flex size-20 items-center justify-center overflow-hidden rounded-2xl p-1.5 ring-2 ring-grape/15 transition-all hover:ring-grape/40 aria-pressed:ring-4 aria-pressed:ring-grape"
                style={{ background: product.stage }}
              >
                <Image src={img.src} alt="" width={img.width} height={img.height} sizes="80px" className="h-auto max-h-full w-auto max-w-full object-contain" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Buy box */}
      <div>
        <nav aria-label="Breadcrumb" className="text-sm font-medium">
          <ol className="flex flex-wrap gap-2 opacity-75">
            <li>
              <Link href="/shop" className="underline-offset-4 hover:underline">
                Shop
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href={`/shop?category=${product.category}`} className="underline-offset-4 hover:underline">
                {CATEGORY_LABEL[product.category].many}
              </Link>
            </li>
          </ol>
        </nav>
        <h1 className="font-display mt-4 text-[clamp(2.8rem,6vw,5rem)] leading-[0.9]">{product.name}</h1>
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-semibold">
          <Price value={price} was={was} />
          {was && (
            <span className="-rotate-3 rounded-full bg-gum px-3 py-1 text-sm font-bold text-milk">Save {formatPrice(was - price)}</span>
          )}
        </p>
        {product.tagline && <p className="mt-6 max-w-[48ch] text-xl font-medium">{product.tagline}</p>}
        {description && (
          <div className="mt-3 max-w-[56ch] space-y-3 text-lg opacity-85">
            {description.split(/\n{2,}/).map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>
        )}

        {needsModel && (
          <fieldset className="mt-8">
            <legend className="font-semibold">
              Phone model <span className="font-normal opacity-70">(required)</span>
            </legend>
            <ModelPicker
              models={models}
              value={model}
              invalid={showModelHint}
              onChange={(m) => {
                setModel(m);
                setShowModelHint(false);
              }}
            />
            {showModelHint && (
              <p role="alert" className="mt-2 font-semibold text-gum-deep">
                Pick your phone model first.
              </p>
            )}
          </fieldset>
        )}

        {isPoster && (
          <div className="mt-8">
            <PosterOptionsPicker value={poster} onChange={(o) => setPoster({ ...poster, ...o })} />
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {!soon && <QuantityStepper value={qty} onChange={setQty} label="Quantity" />}
          {needsModel && !model ? (
            <button type="button" className="btn flex-1 sm:flex-none" onClick={() => setShowModelHint(true)}>
              Add to bag <span className="wink-eye" aria-hidden />
            </button>
          ) : (
            <AddToBagButton
              product={product}
              variant={model || undefined}
              poster={isPoster ? poster : undefined}
              quantity={qty}
              className="flex-1 sm:flex-none"
            />
          )}
          {isPoster && (
            <button
              type="button"
              className="btn btn-ghost flex-1 sm:flex-none"
              onClick={() => {
                hangOnSavedWall({ slug: product.slug, size: poster.size, frame: poster.frame, landscape: !!poster.landscape });
                router.push("/posters");
              }}
            >
              Try it on your wall
            </button>
          )}
        </div>
        {soon && <p className="mt-3 font-medium opacity-80">Our tote bags are almost here. Check back soon!</p>}

        {!soon && (
        <Link
          href={isPoster ? "/posters" : `/customize?product=${product.category}`}
          className="wink-host mt-8 flex items-center justify-between gap-4 rounded-[28px] bg-butter p-5 transition-transform duration-300 ease-[var(--ease-gum)] hover:-rotate-1"
        >
          <span>
            <span className="font-display block text-2xl">Got your own design?</span>
            <span className="mt-1 block opacity-80">
              {isPoster
                ? "Upload any picture on the poster wall, pick a size and frame, and see it hanging before you order."
                : `Upload it, add text and place it exactly where you want on a plain ${isCase ? "case" : "tote"}.`}
            </span>
          </span>
          <span className="wink-eye shrink-0 text-2xl" aria-hidden />
        </Link>
        )}
      </div>
    </div>
  );
}
