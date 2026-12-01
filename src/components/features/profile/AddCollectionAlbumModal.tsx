"use client";

import { useEffect, useState } from "react";
import type {
  AlbumSummary,
  CollectionEntry,
  CollectionFormat,
} from "@/types/startrack";

interface AddCollectionAlbumModalProps {
  collection: CollectionEntry[];
  onAdd: (album: AlbumSummary, format: CollectionFormat) => void;
  onClose: () => void;
}

export function AddCollectionAlbumModal({
  collection,
  onAdd,
  onClose,
}: AddCollectionAlbumModalProps) {
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState<CollectionFormat>("vinyl");
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/deezer/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error("La recherche est indisponible pour le moment.");
        }

        const data = (await response.json()) as {
          albums?: AlbumSummary[];
          error?: string;
        };
        if (data.error) throw new Error(data.error);
        setAlbums(data.albums ?? []);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Une erreur est survenue pendant la recherche.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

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
        aria-labelledby="add-collection-album-title"
        className="flex max-h-[85vh] w-full max-w-[393px] flex-col rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="add-collection-album-title"
            className="font-display text-[22px] text-text-main"
          >
            Ajouter un album
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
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

        <div className="relative">
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              setAlbums([]);
              setLoading(Boolean(value.trim()));
              setError("");
            }}
            placeholder="Rechercher un album ou un artiste..."
            className="h-11 w-full rounded-full border border-white/20 bg-white/10 px-4 pr-11 text-sm text-bg-light outline-none placeholder:text-bg-light/50 focus:border-text-main"
          />
          <img
            src="/icons/recherche.svg"
            alt=""
            aria-hidden="true"
            width="17"
            height="17"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 opacity-70"
          />
        </div>

        <div className="no-scrollbar mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
          {loading && (
            <p className="py-3 text-center text-sm text-bg-light/70">
              Recherche en cours...
            </p>
          )}
          {error && (
            <p role="alert" className="py-3 text-center text-sm text-action-error">
              {error}
            </p>
          )}
          {!query.trim() && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Recherche un album à ajouter à ta collection.
            </p>
          )}
          {query.trim() && !loading && !error && albums.length === 0 && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Aucun album trouvé.
            </p>
          )}
          {albums.map((album) => {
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
                  <span
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-sm text-bg-light/60"
                  >
                    {album.title.slice(0, 1)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-bg-light">
                    {album.title}
                  </span>
                  <span className="block truncate text-xs text-bg-light/60">
                    {album.artistName}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-text-main">
                  {alreadyAdded ? (
                    "Déjà ajouté"
                  ) : (
                    <>
                      <img src="/icons/plus.svg" alt="" width="14" height="14" />
                      Ajouter
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
