"use client";

import { useState } from "react";
import type { ArtistDetail, CollectionEntry, CollectionFormat } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { AlbumCard } from "@/components/ui/AlbumCard";
import Link from "next/link";

export function ArtistDetailView({ artist }: { artist: ArtistDetail }) {
  const {
    trackedAlbums,
    followedArtists,
    collection,
    toggleFollowArtist,
    toggleCollection,
  } = useStartrack();
  const [collectionOpen, setCollectionOpen] = useState(false);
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
                ? "Ne plus suivre l’artiste"
                : "Suivre l’artiste"
            }
            aria-pressed={isFollowed}
            className={`glass-circle w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isFollowed
                ? "!bg-bg-light !border-bg-light text-bg-dark"
                : "text-bg-light"
            }`}
          >
            <WishlistIcon />
          </button>
          <button
            type="button"
            onClick={() => setCollectionOpen(true)}
            aria-label="Ajouter un album de cet artiste à ma collection"
            className="flex h-10 items-center gap-2 rounded-full border border-bg-light/35 bg-bg-dark/55 px-3 text-xs text-bg-light transition-colors hover:border-bg-light/70"
          >
            <PlusIcon />
            Collection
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
      {collectionOpen && (
        <ArtistCollectionModal
          artist={artist}
          collection={collection}
          onAdd={(album, format) => toggleCollection(album, format)}
          onClose={() => setCollectionOpen(false)}
        />
      )}
    </div>
  );
}

function ArtistCollectionModal({
  artist,
  collection,
  onAdd,
  onClose,
}: {
  artist: ArtistDetail;
  collection: CollectionEntry[];
  onAdd: (album: ArtistDetail["albums"][number], format: CollectionFormat) => void;
  onClose: () => void;
}) {
  const [format, setFormat] = useState<CollectionFormat>("vinyl");

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="artist-collection-title"
        className="flex max-h-[85vh] w-full max-w-[393px] flex-col rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="artist-collection-title"
            className="font-display text-[22px] text-text-main"
          >
            Ajouter à ma collection
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
          >
            <span aria-hidden="true" className="text-lg text-bg-light">×</span>
          </button>
        </div>

        <div className="mb-4 flex gap-2">
          {(["vinyl", "cd"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={format === option}
              onClick={() => setFormat(option)}
              className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${
                format === option
                  ? "border-text-main bg-text-main/15 text-text-main"
                  : "border-white/20 text-bg-light/70"
              }`}
            >
              {option === "vinyl" ? "Vinyle" : "CD"}
            </button>
          ))}
        </div>

        <div className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto">
          {artist.albums.map((album) => {
            const alreadyAdded = collection.some(
              (entry) =>
                entry.album.id === album.id && entry.format === format,
            );
            return (
              <button
                key={album.id}
                type="button"
                disabled={alreadyAdded}
                onClick={() => onAdd(album, format)}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-white/10 disabled:cursor-default disabled:opacity-55"
              >
                {album.coverUrl ? (
                  <img
                    src={album.coverUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm text-bg-light/60">
                    {album.title.slice(0, 1)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-bg-light">
                    {album.title}
                  </span>
                  <span className="block truncate text-xs text-bg-light/60">
                    {artist.name}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-text-main">
                  {alreadyAdded ? "Déjà ajouté" : "Ajouter"}
                </span>
              </button>
            );
          })}
          {artist.albums.length === 0 && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Aucun album disponible pour cet artiste.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function WishlistIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="17"
      viewBox="0 0 14 17"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13 16V2.67C13 1.75 12.23 1 11.29 1H2.71C1.77 1 1 1.75 1 2.67V16L7 13.08 13 16Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M9 1v16M17 9H1" />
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