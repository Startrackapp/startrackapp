import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { AlbumCard } from "@/components/ui/AlbumCard";
import {
  getHomeCatalog,
  NEW_RELEASE_GENRES,
} from "@/lib/services/deezer";
import type { AlbumSummary } from "@/types/startrack";

async function NouveautesContent() {
  let newReleases: AlbumSummary[];
  try {
    ({ newReleases } = await getHomeCatalog());
  } catch (error) {
    console.error("Impossible de charger les nouveautés Deezer.", error);
    return (
      <p role="alert" className="text-sm text-action-error">
        Impossible de charger les nouveautés Deezer pour le moment.
      </p>
    );
  }

  const knownGenres = new Set<string>(
    NEW_RELEASE_GENRES.map((genre) => genre.name),
  );
  const genreSections = [
    ...NEW_RELEASE_GENRES.map((genre) => ({
      title: genre.name,
      albums: newReleases
        .filter((album) => album.genre === genre.name)
        .slice(0, 3),
    })),
    {
      title: "Autres",
      albums: newReleases.filter(
        (album) => !album.genre || !knownGenres.has(album.genre),
      ).slice(0, 3),
    },
  ].filter((section) => section.albums.length > 0);

  return (
    <div className="space-y-5">
      {genreSections.length === 0 ? (
        <p className="text-sm text-bg-light/70">
          Aucune nouvelle sortie Deezer trouvée pour ces genres ces trois derniers mois.
        </p>
      ) : genreSections.map(({ title, albums }) => (
        <section key={title} className="space-y-3">
          <h2 className="font-display text-[22px] text-text-main">{title}</h2>
          <div className="grid grid-cols-3 gap-[5px]">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} variant="poster" />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function NouveautesPage() {
  return (
    <MobileShell title="Nouveautés" showBell={false}>
      <Suspense
        fallback={
          <div className="space-y-5">
            {NEW_RELEASE_GENRES.slice(0, 3).map((genre) => (
              <section key={genre.id} className="space-y-3">
                <div className="h-6 w-28 animate-pulse rounded-full bg-white/10" />
                <div className="grid grid-cols-3 gap-[5px]">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={`${genre.id}-album-${index}`}
                      className="h-[160px] animate-pulse rounded-[26px] bg-white/10"
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        }
      >
        <NouveautesContent />
      </Suspense>
    </MobileShell>
  );
}