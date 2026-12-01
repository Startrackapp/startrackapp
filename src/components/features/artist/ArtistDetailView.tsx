"use client";

import type { ArtistDetail } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { AlbumCard } from "@/components/ui/AlbumCard";
import Link from "next/link";

export function ArtistDetailView({ artist }: { artist: ArtistDetail }) {
  const { trackedAlbums, followedArtists, toggleFollowArtist } = useStartrack();

  const isFollowed = followedArtists.some((a) => a.id === artist.id);
  const total = artist.albums.length;
  const checkedCount = artist.albums.filter(
    (a) => trackedAlbums[a.id]?.status === "completed"
  ).length;
  const pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;

  return (
    <div className="pb-6">
      {/* 245px full-bleed artist cover matching Figma */}
      <div className="relative h-[245px] w-full overflow-hidden">
        <img
          src={artist.pictureXlUrl || artist.pictureUrl}
          alt={artist.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-bg-dark/30 to-bg-dark" />
        <Link
          href="/recherche"
          aria-label="Retour"
          className="glass-circle absolute top-5 left-5 w-9 h-9 rounded-full flex items-center justify-center text-bg-light text-sm"
        >
          <img src="/icons/arrow.svg" alt="" width="9" height="16" className="rotate-180" />
        </Link>
        <div className="absolute inset-x-5 bottom-3 text-center space-y-1">
          <h1 className="font-display text-[32px] leading-tight text-bg-light">
            {artist.name}
          </h1>
          <p className="text-xs text-bg-light/70">
            {artist.nbFan
              ? `${artist.nbFan.toLocaleString("fr-FR")} fans`
              : "Artiste"}
          </p>
        </div>
      </div>

      <div className="px-5 space-y-5">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => toggleFollowArtist(artist)}
            aria-label="Suivre l'artiste"
            className={`glass-circle w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isFollowed ? "!bg-text-main !border-text-main text-bg-dark" : "text-bg-light"
            }`}
          >
            <img src="/icons/wishlist.svg" alt="" width="14" height="17" />
          </button>
        </div>

        {/* Progression pill bar matching Figma Artiste */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm text-bg-light">
            <span>Progression</span>
            <span>{pct}%</span>
          </div>
          <div className="h-3.5 w-full rounded-full border border-bg-light/85 p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-bg-light transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* 3-col discography grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {artist.albums.map((album) => (
            <AlbumCard key={album.id} album={album} variant="minimal" />
          ))}
        </div>

        <section className="space-y-2 pt-2">
          <h2 className="font-display text-2xl text-bg-light">Informations</h2>
          <p className="text-xs leading-relaxed text-bg-light/75">
            {artist.name} propose {total} sorties référencées sur Startrack via Deezer.
            Coche ses albums pour faire progresser ta complétion de discographie ({checkedCount}/{total}).
          </p>
        </section>
      </div>
    </div>
  );
}