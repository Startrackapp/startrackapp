"use client";

import { useState } from "react";
import type { ArtistDetail } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { AlbumCard } from "@/components/ui/AlbumCard";
import Link from "next/link";

export function ArtistDetailView({ artist }: { artist: ArtistDetail }) {
  const {
    trackedAlbums,
    followedArtists,
    toggleAlbumChecked,
    toggleFollowArtist,
  } = useStartrack();
  const [shareMessage, setShareMessage] = useState("");

  const isFollowed = followedArtists.some((a) => a.id === artist.id);
  const total = artist.albums.length;
  const checkedCount = artist.albums.filter(
    (a) => trackedAlbums[a.id]?.status === "completed"
  ).length;
  const pct = total > 0 ? Math.round((checkedCount / total) * 100) : 0;

  const shareArtist = async () => {
    const url = new URL(`/artiste/${artist.id}`, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({
          title: artist.name,
          text: `Découvre ${artist.name} sur Startrack`,
          url,
        });
        setShareMessage("Fiche artiste partagée.");
      } else {
        await navigator.clipboard.writeText(url);
        setShareMessage("Lien copié.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Impossible de partager la fiche artiste.", error);
      setShareMessage("Impossible de partager cette fiche pour le moment.");
    }
  };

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
            aria-label={
              isFollowed
                ? `Retirer ${artist.name} de ma wishlist`
                : `Ajouter ${artist.name} à ma wishlist`
            }
            aria-pressed={isFollowed}
            className={`glass-circle flex h-10 items-center justify-center gap-2 rounded-full px-3 text-xs transition-colors cursor-pointer ${
              isFollowed
                ? "!bg-bg-light !border-bg-light text-bg-dark"
                : "text-bg-light"
            }`}
          >
            <WishlistIcon active={isFollowed} />
            <span>{isFollowed ? "Dans ma wishlist" : "Ajouter à ma wishlist"}</span>
          </button>
          <button
            type="button"
            onClick={() => void shareArtist()}
            aria-label="Partager la fiche artiste"
            className="glass-circle w-10 h-10 rounded-full flex items-center justify-center text-bg-light transition-colors cursor-pointer"
          >
            <ShareIcon />
          </button>
        </div>
        {shareMessage && (
          <p role="status" className="text-center text-xs text-bg-light/70">
            {shareMessage}
          </p>
        )}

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
          {artist.albums.map((album) => {
            const isCompleted = trackedAlbums[album.id]?.status === "completed";
            return (
              <div key={album.id} className="relative min-w-0">
                <AlbumCard
                  album={album}
                  variant="minimal"
                  showCompletedBadge={false}
                />
                <button
                  type="button"
                  onClick={() => toggleAlbumChecked(album, 0)}
                  aria-label={
                    isCompleted
                      ? `Marquer ${album.title} comme non écouté`
                      : `Marquer ${album.title} comme écouté`
                  }
                  aria-pressed={isCompleted}
                  className={`glass-circle absolute left-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isCompleted
                      ? "!bg-action-main !border-action-main text-bg-light"
                      : "bg-bg-dark/70 text-bg-light"
                  }`}
                >
                  <AlbumCheckIcon />
                </button>
              </div>
            );
          })}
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

function WishlistIcon({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="17"
      viewBox="0 0 14 17"
      fill="none"
    >
      <path
        d="M13 16V2.66667C13 1.74619 12.2325 1 11.2857 1H2.71429C1.76751 1 1 1.74619 1 2.66667V16L7 13.0833L13 16Z"
        stroke={active ? "currentColor" : "#FFDBEA"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlbumCheckIcon() {
  return (
    <svg
      aria-hidden="true"
      width="13"
      height="10"
      viewBox="0 0 18 13"
      fill="none"
    >
      <path
        d="M17 1L6 12L1 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="20"
      viewBox="0 0 20 22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="16" cy="4" r="3" />
      <circle cx="4" cy="11" r="3" />
      <circle cx="16" cy="18" r="3" />
      <path d="m6.6 9.5 6.8-4M6.6 12.5l6.8 4" />
    </svg>
  );
}