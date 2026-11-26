import { Suspense } from "react";
import { AdminBar } from "@/components/admin/AdminBar";
import { MetaPixelForm } from "@/components/admin/MetaPixelForm";
import { requireAdmin } from "@/lib/server/auth";
import { readMetaPixelIds } from "@/lib/server/settings";

export const metadata = { title: "Store settings" };

export default function SettingsPage() {
  return (
    <>
      <AdminBar />
      <main id="main" className="mx-auto max-w-[900px] px-5 py-10">
        <h1 className="font-display text-5xl">Store settings</h1>
        <div className="mt-8">
          <Suspense fallback={<p className="py-20 text-center opacity-60">Loading…</p>}>
            <Settings />
          </Suspense>
        </div>
      </main>
    </>
  );
}

async function Settings() {
  await requireAdmin();
  return <MetaPixelForm ids={await readMetaPixelIds()} />;
}
