import type { Metadata } from "next";
import { PageBlink } from "@/components/layout/PageBlink";
import { PosterWall } from "@/components/posters/PosterWall";

export const metadata: Metadata = {
  title: "Posters",
  description:
    "Hang WINKY posters on a wall before you buy: pick designs or upload your own picture, try sizes and black or white frames, and order the whole wall.",
};

export default function PostersPage() {
  return (
    <>
      <PageBlink />
      <PosterWall page />
    </>
  );
}
