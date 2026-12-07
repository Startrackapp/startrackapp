"use client";

import { useEffect, useState } from "react";
import type { AlbumSummary } from "@/types/startrack";

export function AlbumSearchModal({
  selectedAlbumIds,
  onClose,
  onSelect,
}: {
  selectedAlbumIds: string[];
  onClose: () => void;
  onSelect: (album: AlbumSummary) => void;
}) {
  const [query, setQuery] = useState("");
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
        const data = (await response.json()) as {
          albums?: AlbumSummary[];
          error?: string;
        };
        if (!response.ok || data.error) {
          throw new Error(data.error ?? "La recherche est indisponible.");
        }
        setAlbums(data.albums ?? []);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setAlbums([]);
        setError(
          caught instanceof Error
            ? caught.message
            : "Impossible de rechercher des albums.",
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
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-top-album-title"
        className="startrack-enter flex max-h-[85vh] w-full max-w-[393px] flex-col rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="add-top-album-title"
            className="font-display text-[22px] text-text-main"
          >
            Ajouter un album favori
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
        <input
          autoFocus
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAlbums([]);
            setLoading(Boolean(event.target.value.trim()));
            setError("");
          }}
          aria-label="Rechercher un album"
          placeholder="Rechercher un album..."
          className="h-11 w-full rounded-full border border-white/20 bg-white/10 px-4 text-sm text-bg-light outline-none placeholder:text-bg-light/50 focus:border-text-main"
        />
        <div className="no-scrollbar mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto">
          {loading && (
            <p role="status" className="py-3 text-center text-sm text-bg-light/70">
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
              Recherche un album à ajouter à tes favoris.
            </p>
          )}
          {query.trim() && !loading && !error && albums.length === 0 && (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Aucun album trouvé.
            </p>
          )}
          {albums.map((album) => {
            const alreadySelected = selectedAlbumIds.includes(album.id);
            return (
              <button
                key={album.id}
                type="button"
                disabled={alreadySelected}
                onClick={() => onSelect(album)}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-white/10 disabled:opacity-55"
              >
                <img
                  src={album.coverUrl}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-bg-light">
                    {album.title}
                  </span>
                  <span className="block truncate text-xs text-bg-light/60">
                    {album.artistName}
                  </span>
                </span>
                {alreadySelected && (
                  <span className="shrink-0 text-xs text-bg-light/50">
                    Déjà ajouté
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
