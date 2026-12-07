"use client";

import { useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { useStartrack } from "@/lib/store";
import type { AlbumSummary } from "@/types/startrack";

type Tab = "albums" | "artistes" | "listenlist";

export default function BibliothequePage() {
  const { trackedAlbums, listenlist, followedArtists, theme } = useStartrack();
  const [tab, setTab] = useState<Tab>("albums");

  const entries = Object.values(trackedAlbums);
  const compareByReleaseDate = (a: AlbumSummary, b: AlbumSummary) =>
    (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "") ||
    a.title.localeCompare(b.title, "fr", { sensitivity: "base" });
  const started = entries
    .filter((e) => e.status === "started")
    .map((e) => e.album)
    .sort(compareByReleaseDate);
  const completed = entries
    .filter((e) => e.status === "completed")
    .map((e) => e.album)
    .sort(compareByReleaseDate);
  const dropped = entries
    .filter((e) => e.status === "dropped")
    .map((e) => e.album)
    .sort(compareByReleaseDate);
  const sortedListenlist = [...listenlist].sort(compareByReleaseDate);

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "albums", label: "Albums" },
    { id: "artistes", label: "Artistes" },
    { id: "listenlist", label: "Listenlist" },
  ];

  return (
    <MobileShell showTopBar={false} noPadding>
      <div className="px-5 pb-5 pt-7">
        <h1 className="font-display text-[36px] leading-none startrack-gradient-text">
          Ma bibliothèque
        </h1>

        <div className="mt-7 flex gap-2.5 overflow-x-auto no-scrollbar">
          {tabs.map(({ id, label }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(id)}
                className={`h-[38px] shrink-0 rounded-full border px-3.5 text-[13px] transition-colors ${
                  active
                    ? theme === "light"
                      ? "border-[#d0c7ae] bg-[#eadfca] text-[#222222]"
                      : "border-white/25 bg-[#4a3222] text-[#fff7de]"
                    : theme === "light"
                      ? "border-[#c1b8a2] bg-transparent text-[#222222]/85"
                      : "border-white/25 bg-transparent text-bg-light/85"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {tab === "albums" && (
          <div className="mt-4 space-y-4">
            <LibraryStatusSection title="Commencés" albums={started} />
            <LibraryStatusSection
              title="Terminés"
              albums={completed}
              initialLimit={9}
            />
            <LibraryStatusSection title="Arrêtés" albums={dropped} />
          </div>
        )}

        {tab === "artistes" && (
          <div className="mt-4">
            {followedArtists.length === 0 ? (
              <p className="text-xs text-bg-light/60">
                Suis des artistes depuis la recherche ou leurs fiches pour suivre ta progression.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-x-3 gap-y-4">
                {followedArtists.map((art) => (
                  <Link
                    key={art.id}
                    href={`/artiste/${art.id}`}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <div className="aspect-square w-full overflow-hidden rounded-full bg-white/10">
                      <img
                        src={art.pictureUrl}
                        alt={art.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="w-full truncate text-center text-xs text-bg-light">
                      {art.name}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "listenlist" && (
          <div className="mt-4">
            {sortedListenlist.length > 0 ? (
              <LibraryAlbumGrid albums={sortedListenlist} />
            ) : (
              <p className="text-xs text-bg-light/60">
                Ta Listenlist est vide.
              </p>
            )}
          </div>
        )}
      </div>
    </MobileShell>
  );
}

function LibraryStatusSection({
  title,
  albums,
  initialLimit,
}: {
  title: string;
  albums: AlbumSummary[];
  initialLimit?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const visibleAlbums =
    initialLimit && !expanded ? albums.slice(0, initialLimit) : albums;

  return (
    <section className="space-y-2">
      <h2 className="font-display text-[20px] leading-6 text-text-main">{title}</h2>
      {albums.length > 0 ? (
        <>
          <LibraryAlbumGrid albums={visibleAlbums} />
          {initialLimit && albums.length > initialLimit && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((current) => !current)}
              className="w-full rounded-full border border-white/20 py-2.5 text-sm text-bg-light transition-colors hover:bg-white/10"
            >
              {expanded ? "Afficher moins" : "Afficher plus"}
            </button>
          )}
        </>
      ) : (
        <p className="text-xs text-bg-light/50">Aucun album pour le moment.</p>
      )}
    </section>
  );
}

function LibraryAlbumGrid({ albums }: { albums: AlbumSummary[] }) {
  return (
    <div className="grid grid-cols-3 gap-[5px]">
      {albums.map((album) => (
        <LibraryAlbumCard key={album.id} album={album} />
      ))}
    </div>
  );
}

function LibraryAlbumCard({ album }: { album: AlbumSummary }) {
  return (
    <Link
      href={`/album/${album.id}`}
      aria-label={`${album.title} par ${album.artistName}`}
      className="block"
    >
      <div className="relative h-[160px] overflow-hidden rounded-[28px] bg-[#dfe2e7]">
        <img
          src={album.coverUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-2.5 pt-8">
          <p className="truncate text-[14px] leading-5 text-white">
            {album.title}
          </p>
          <p className="truncate text-[10px] leading-3 text-action-main">
            {album.artistName}
          </p>
        </div>
      </div>
    </Link>
  );
}