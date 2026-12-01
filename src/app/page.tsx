import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { HomeFeed } from "@/components/features/home/HomeFeed";
import { getHomeCatalog } from "@/lib/services/deezer";

async function HomeContent() {
  let catalog: Awaited<ReturnType<typeof getHomeCatalog>>;
  try {
    catalog = await getHomeCatalog();
  } catch (error) {
    console.error("Impossible de charger le catalogue Deezer.", error);
    return (
      <p role="alert" className="text-sm text-action-error">
        Impossible de charger les nouveautés Deezer pour le moment.
      </p>
    );
  }

  return (
    <HomeFeed
      newReleases={catalog.newReleases}
      trending={catalog.trending}
      topArtists={catalog.topArtists}
    />
  );
}

export default function HomePage() {
  return (
    <MobileShell title="Accueil">
      <Suspense
        fallback={
          <div className="space-y-5 pt-2 animate-pulse">
            <section className="space-y-2.5">
              <div className="h-6 w-32 rounded-full bg-white/10" />
              <div className="h-[160px] rounded-[28px] bg-white/10" />
              <div className="grid grid-cols-3 gap-[5px]">
                <div className="h-[160px] rounded-[28px] bg-white/10" />
                <div className="h-[160px] rounded-[28px] bg-white/10" />
                <div className="h-[160px] rounded-[28px] bg-white/10" />
              </div>
            </section>
            <div className="grid grid-cols-3 gap-[5px]">
              <div className="aspect-square rounded-[28px] bg-white/10" />
              <div className="aspect-square rounded-[28px] bg-white/10" />
              <div className="aspect-square rounded-[28px] bg-white/10" />
            </div>
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </MobileShell>
  );
}