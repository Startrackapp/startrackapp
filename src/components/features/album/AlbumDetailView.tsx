"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AlbumDetail, Review } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { ReviewModal } from "./ReviewModal";
import { ShareModal } from "./ShareModal";
import { RatingStars } from "@/components/ui/RatingStars";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

interface AlbumPalette {
  background: string;
  foreground: string;
}

const DEFAULT_ALBUM_PALETTE: AlbumPalette = {
  background: "#fff7de",
  foreground: "#222222",
};

function extractAlbumPalette(image: HTMLImageElement): AlbumPalette {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("Impossible de lire les couleurs de la pochette.");
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  const buckets = new Map<number, { red: number; green: number; blue: number; count: number }>();
  const average = { red: 0, green: 0, blue: 0, count: 0 };

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const alpha = pixels[index + 3];
    if (alpha < 200) continue;

    average.red += red;
    average.green += green;
    average.blue += blue;
    average.count += 1;

    const brightest = Math.max(red, green, blue);
    const darkest = Math.min(red, green, blue);
    if (brightest - darkest < 28 || brightest < 36 || brightest > 245) continue;

    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const bucket = buckets.get(key) ?? { red: 0, green: 0, blue: 0, count: 0 };
    bucket.red += red;
    bucket.green += green;
    bucket.blue += blue;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  let dominant: { red: number; green: number; blue: number; count: number } | undefined;
  let dominantScore = 0;
  for (const bucket of buckets.values()) {
    const red = bucket.red / bucket.count;
    const green = bucket.green / bucket.count;
    const blue = bucket.blue / bucket.count;
    const brightest = Math.max(red, green, blue);
    const darkest = Math.min(red, green, blue);
    const saturation = (brightest - darkest) / brightest;
    const brightness = (red + green + blue) / (3 * 255);
    const score = bucket.count * saturation * brightness ** 1.5;

    if (score > dominantScore) {
      dominant = bucket;
      dominantScore = score;
    }
  }

  const color = dominant?.count ? dominant : average;
  if (!color.count) {
    throw new Error("La pochette ne contient aucune couleur exploitable.");
  }

  const red = Math.round(color.red / color.count);
  const green = Math.round(color.green / color.count);
  const blue = Math.round(color.blue / color.count);
  const toLinear = (channel: number) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance =
    0.2126 * toLinear(red) +
    0.7152 * toLinear(green) +
    0.0722 * toLinear(blue);

  return {
    background: `rgb(${red}, ${green}, ${blue})`,
    foreground: luminance > 0.24 ? "#222222" : "#fff7de",
  };
}

export function AlbumDetailView({ album }: { album: AlbumDetail }) {
  const router = useRouter();
  const {
    profile,
    trackedAlbums,
    listenlist,
    collection,
    reviews,
    lists,
    toggleAlbumChecked,
    toggleTrackChecked,
    toggleListenlist,
    setAlbumStatus,
    toggleCollection,
    toggleAlbumInList,
    deleteReview,
  } = useStartrack();

  const [reviewOpen, setReviewOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [listPickerOpen, setListPickerOpen] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [deleteReviewConfirm, setDeleteReviewConfirm] = useState<Review | null>(null);
  const [albumPalette, setAlbumPalette] = useState(DEFAULT_ALBUM_PALETTE);
  const [loadedCoverUrl, setLoadedCoverUrl] = useState<string | null>(null);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const coverImageRef = useRef<HTMLImageElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const tracked = trackedAlbums[album.id];
  const isCompleted = tracked?.status === "completed";
  const isDropped = tracked?.status === "dropped";
  const checkedSet = new Set(tracked?.checkedTrackIds ?? []);
  const inListenlist = listenlist.some((item) => item.id === album.id);
  const hasVinyl = collection.some(
    (item) => item.album.id === album.id && item.format === "vinyl",
  );
  const hasCd = collection.some(
    (item) => item.album.id === album.id && item.format === "cd",
  );
  const albumReviews = reviews.filter((review) => review.album.id === album.id);
  const myReview = albumReviews.find(
    (review) => review.authorHandle === profile.handle,
  );
  const coverUrl = album.coverXlUrl || album.coverUrl;

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    const image = coverImageRef.current;
    if (!image || !coverUrl) return;

    const updatePalette = () => {
      setLoadedCoverUrl(coverUrl);
      try {
        setAlbumPalette(extractAlbumPalette(image));
      } catch (error) {
        console.error("Impossible d’extraire les couleurs de la pochette.", error);
      }
    };
    const reportLoadError = () => {
      setLoadedCoverUrl(coverUrl);
      setFailedCoverUrl(coverUrl);
      console.error("Impossible de charger la pochette de l’album.");
    };

    if (image.complete) {
      if (image.naturalWidth > 0) updatePalette();
      else reportLoadError();
      return;
    }

    image.addEventListener("load", updatePalette);
    image.addEventListener("error", reportLoadError);
    return () => {
      image.removeEventListener("load", updatePalette);
      image.removeEventListener("error", reportLoadError);
    };
  }, [coverUrl]);

  const handlePlayPreview = (trackId: string, previewUrl?: string) => {
    if (!previewUrl) {
      setPreviewError("Aucun extrait n’est disponible pour ce morceau.");
      return;
    }
    setPreviewError("");
    if (playingTrackId === trackId) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingTrackId(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(previewUrl);
    audioRef.current = audio;
    const handlePlaybackError = () => {
      if (audioRef.current !== audio) return;
      audioRef.current = null;
      setPlayingTrackId(null);
      setPreviewError("Impossible de lire cet extrait.");
    };
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingTrackId(null);
      }
    };
    audio.onerror = handlePlaybackError;
    void audio.play().then(
      () => {
        if (audioRef.current === audio) setPlayingTrackId(trackId);
      },
      handlePlaybackError,
    );
  };

  return (
    <div className="pb-6">
      <header className="relative h-[275px] w-full overflow-hidden">
        {coverUrl && failedCoverUrl === coverUrl ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImagePlaceholder size={42} />
          </div>
        ) : coverUrl ? (
          <>
            {loadedCoverUrl !== coverUrl && (
              <div
                aria-hidden="true"
                className="absolute inset-0 animate-pulse bg-white/10"
              />
            )}
            <img
              ref={coverImageRef}
              src={coverUrl}
              alt=""
              crossOrigin="anonymous"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                loadedCoverUrl === coverUrl ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImagePlaceholder size={42} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-bg-dark/35 to-bg-dark" />
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="glass-circle absolute left-5 top-5 flex h-9 w-9 items-center justify-center rounded-full text-bg-light"
        >
          <img
            src="/icons/arrow.svg"
            alt=""
            width="9"
            height="16"
            className="rotate-180"
          />
        </button>
        <h1 className="absolute inset-x-5 bottom-0 text-center font-display text-[32px] leading-tight text-bg-light">
          {album.title}
        </h1>
      </header>

      <div className="px-5">
        <div className="pt-2 text-center">
          <Link
            href={`/artiste/${album.artistId}`}
            className="text-base text-bg-light/95 transition-colors hover:text-action-main"
          >
            {album.artistName}
          </Link>
          {album.genre && (
            <p className="text-xs text-bg-light/80">{album.genre}</p>
          )}
          <p className="text-xs text-bg-light/60">
            {album.nbTracks} {album.nbTracks === 1 ? "titre" : "titres"}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              setAlbumStatus(
                album,
                isDropped ? "started" : "dropped",
                album.tracks.length,
              )
            }
            aria-label={
              isDropped
                ? "Reprendre cet album"
                : "Marquer l’album comme abandonné"
            }
            aria-pressed={isDropped}
            className={`glass-circle flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isDropped
                ? "border-action-error bg-action-error/20 text-action-error"
                : "text-bg-light"
            }`}
          >
            <CrossIcon />
          </button>
          <button
            type="button"
            onClick={() =>
              toggleAlbumChecked(
                album,
                album.tracks.length,
                album.tracks.map((track) => track.id),
              )
            }
            aria-label={
              isCompleted
                ? "Marquer l'album comme non écouté"
                : "Marquer l'album écouté"
            }
            aria-pressed={isCompleted}
            className={`glass-circle flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isCompleted
                ? "border-transparent"
                : "text-bg-light"
            }`}
            style={
              isCompleted
                ? {
                    borderColor: albumPalette.background,
                    backgroundColor: albumPalette.background,
                    color: albumPalette.foreground,
                  }
                : undefined
            }
          >
            <CheckIcon />
          </button>

          <button
            type="button"
            onClick={() =>
              myReview ? setEditingReview(myReview) : setReviewOpen(true)
            }
            aria-label={myReview ? "Modifier mon avis" : "Noter et commenter"}
            className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light transition-colors hover:border-text-main"
          >
            <img src="/icons/review.svg" alt="" width="18" height="18" />
          </button>

          <button
            type="button"
            onClick={() => toggleListenlist(album)}
            aria-label={
              inListenlist
                ? "Retirer de la Listenlist"
                : "Ajouter à la Listenlist"
            }
            aria-pressed={inListenlist}
            className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light transition-colors"
            style={
              inListenlist
                ? {
                    borderColor: albumPalette.background,
                    backgroundColor: albumPalette.background,
                    color: albumPalette.foreground,
                  }
                : undefined
            }
          >
            <WishlistIcon />
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Partager l'album"
            className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light transition-colors hover:border-action-main"
          >
            <img src="/icons/partage.svg" alt="" width="16" height="18" />
          </button>
        </div>

        <section className="mt-6 space-y-3" aria-label="Morceaux de l’album">
          {album.tracks.map((track) => {
            const checked = isCompleted || checkedSet.has(track.id);
            const isPlaying = playingTrackId === track.id;

            return (
              <div
                key={track.id}
                className={`flex h-9 items-center justify-between rounded-full px-2.5 transition-colors ${
                  checked ? "" : "text-bg-light hover:bg-white/5"
                }`}
                style={
                  checked
                    ? {
                        backgroundColor: albumPalette.background,
                        color: albumPalette.foreground,
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() =>
                    toggleTrackChecked(album, track.id, album.tracks.length)
                  }
                  aria-label={
                    `${checked ? "Décocher" : "Cocher"} ${track.title}`
                  }
                  aria-pressed={checked}
                  className="min-w-0 flex-1 truncate text-left text-[15px]"
                >
                  {track.title}
                </button>

                <div className="flex shrink-0 items-center gap-2 pl-2">
                  <button
                    type="button"
                    onClick={() =>
                      toggleTrackChecked(album, track.id, album.tracks.length)
                    }
                    aria-label={`${checked ? "Décocher" : "Cocher"} ${track.title}`}
                    aria-pressed={checked}
                    className="flex h-7 w-7 items-center justify-center rounded-full"
                  >
                    <CheckIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlayPreview(track.id, track.previewUrl)}
                    aria-label={
                      !track.previewUrl
                        ? `Aucun extrait disponible pour ${track.title}`
                        : isPlaying
                          ? `Mettre en pause ${track.title}`
                          : `Écouter ${track.title}`
                    }
                    aria-pressed={isPlaying}
                    disabled={!track.previewUrl}
                    title={!track.previewUrl ? "Aucun extrait disponible" : undefined}
                    className="flex h-7 w-7 items-center justify-center rounded-full disabled:opacity-40"
                  >
                    <TrackPlayIcon isPlaying={isPlaying} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareOpen(true)}
                    aria-label={`Partager ${track.title}`}
                    className="flex h-7 w-7 items-center justify-center rounded-full"
                  >
                    <ShareIcon />
                  </button>
                </div>
              </div>
            );
          })}
          {previewError && (
            <p role="status" className="px-2 text-xs text-action-error">
              {previewError}
            </p>
          )}
        </section>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => toggleCollection(album, "vinyl")}
            className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] ${
              hasVinyl
                ? "border-action-main bg-action-main/20 text-action-main"
                : "border-bg-light/25 text-bg-light/70"
            }`}
          >
            Vinyle
          </button>
          <button
            type="button"
            onClick={() => toggleCollection(album, "cd")}
            className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] ${
              hasCd
                ? "border-action-main bg-action-main/20 text-action-main"
                : "border-bg-light/25 text-bg-light/70"
            }`}
          >
            CD
          </button>
          <button
            type="button"
            onClick={() => setListPickerOpen((open) => !open)}
            className="cursor-pointer rounded-full border border-bg-light/25 px-3 py-1 text-[11px] text-bg-light/70 hover:border-text-main"
          >
            Liste
          </button>
        </div>

        {listPickerOpen && (
          <div className="mt-3 space-y-2 rounded-2xl border border-white/15 bg-white/5 p-3">
            <p className="text-xs text-bg-light/70">Ajouter à une liste :</p>
            <div className="flex flex-wrap gap-2">
              {lists.map((list) => {
                const inList = list.albums.some((item) => item.id === album.id);
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => toggleAlbumInList(list.id, album)}
                    aria-pressed={inList}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${
                      inList
                        ? "border-text-main bg-text-main/25 text-text-main"
                        : "border-white/20 text-bg-light/80"
                    }`}
                  >
                    {list.title}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {albumReviews.length > 0 && (
          <section className="mt-7 space-y-3 border-t border-white/10 pt-4">
            <h2 className="font-display text-xl text-text-main">Avis</h2>
            {albumReviews.map((review) => (
              <div key={review.id} className="space-y-1.5 rounded-2xl bg-white/5 p-3.5">
                <div className="flex justify-between text-xs">
                  <span className="text-bg-light">{review.authorName}</span>
                  <div className="flex items-center gap-2">
                    <RatingStars rating={review.rating} size={13} />
                    {review.authorHandle === profile.handle && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Modifier l'avis sur ${album.title}`}
                          onClick={() => setEditingReview(review)}
                          className="glass-circle flex h-8 w-8 items-center justify-center rounded-full"
                        >
                          <img src="/icons/modif.svg" alt="" width="16" height="16" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer l'avis sur ${album.title}`}
                          onClick={() => setDeleteReviewConfirm(review)}
                          className="glass-circle flex h-8 w-8 items-center justify-center rounded-full"
                        >
                          <img src="/icons/poubelle.svg" alt="" width="15" height="17" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <p className="text-xs text-bg-light/80">
                  {review.targetTrackTitle && (
                    <span className="mr-1 inline-flex max-w-full items-center gap-1 rounded-full border border-text-main/35 bg-text-main/10 px-2 py-0.5 align-middle text-[11px] text-text-main">
                      <span aria-hidden="true">♫</span>
                      <span className="truncate">{review.targetTrackTitle}</span>
                    </span>
                  )}
                  {review.comment}
                </p>
              </div>
            ))}
          </section>
        )}
      </div>

      {(reviewOpen || editingReview !== null) && (
        <ReviewModal
          key={editingReview?.id ?? `new-${album.id}`}
          album={album}
          tracks={album.tracks}
          open
          onClose={() => {
            setReviewOpen(false);
            setEditingReview(null);
          }}
          review={editingReview ?? undefined}
        />
      )}
      {deleteReviewConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-review-title"
          className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 p-4"
          onClick={() => setDeleteReviewConfirm(null)}
        >
          <section
            className="w-full max-w-md rounded-[28px] border border-stroke-default bg-bg-dark p-5"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-review-title" className="font-display text-xl text-text-main">
              Supprimer cet avis ?
            </h2>
            <p className="mt-2 text-sm text-bg-light/70">
              Cette action supprimera définitivement ta note sur {album.title}.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setDeleteReviewConfirm(null)}
                className="glass-circle h-11 flex-1 rounded-full text-sm"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteReview(deleteReviewConfirm.id);
                  setDeleteReviewConfirm(null);
                }}
                className="h-11 flex-1 rounded-full bg-action-error text-sm text-bg-light"
              >
                Supprimer
              </button>
            </div>
          </section>
        </div>
      )}
      <ShareModal
        album={album}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function TrackPlayIcon({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="currentColor"
    >
      {isPlaying ? (
        <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
      ) : (
        <path d="M8 5v14l11-7z" />
      )}
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="22"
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
