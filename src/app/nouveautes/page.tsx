import { Suspense } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { AlbumCard } from "@/components/ui/AlbumCard";
import { getHomeCatalog } from "@/lib/services/deezer";

async function NouveautesContent() {
  const { newReleases, trending } = await getHomeCatalog().catch(() => ({
    newReleases: [],
    trending: [],
    recommended: [],
    topArtists: [],
  }));
  const selectGenreAlbums = (genrePattern: RegExp, excludedIds: Set<string>) => {
    const available = trending.filter((album) => !excludedIds.has(album.id));
    const matching = available.filter((album) =>
      genrePattern.test(album.genre?.toLocaleLowerCase("fr") ?? ""),
    );
    return [...matching, ...available.filter((album) => !matching.includes(album))]
      .slice(0, 6);
  };
  const popAlbums = selectGenreAlbums(/\bpop\b/, new Set());
  const rapAlbums = selectGenreAlbums(
    /rap|hip[\s-]?hop/,
    new Set(popAlbums.map((album) => album.id)),
  );

  return (
    <div className="space-y-5">
      {newReleases[0] && <AlbumCard album={newReleases[0]} variant="hero" />}
      {newReleases.length > 1 && (
        <div className="grid grid-cols-3 gap-[5px]">
          {newReleases.slice(1, 4).map((album) => (
            <AlbumCard key={album.id} album={album} variant="poster" />
          ))}
        </div>
      )}
      {[
        { title: "Pop", albums: popAlbums },
        { title: "Rap", albums: rapAlbums },
      ].map(({ title, albums }) => (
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
      <Suspense fallback={<div className="h-48 rounded-[22px] bg-white/10 animate-pulse" />}>
        <NouveautesContent />
      </Suspense>
    </MobileShell>
  );
}