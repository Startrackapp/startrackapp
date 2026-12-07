"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStartrack } from "@/lib/store";
import { AlbumCard } from "@/components/ui/AlbumCard";
import { EditIcon } from "@/components/ui/EditIcon";
import { PlusMark } from "@/components/ui/PlusMark";
import type { AlbumSummary } from "@/types/startrack";

export function ListDetailView({ listId }: { listId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ownerId = searchParams.get("user");
  const { lists, friends, updateList, deleteList, toggleAlbumInList } = useStartrack();
  const owner = ownerId ? friends.find((friend) => friend.id === ownerId) : null;
  const isReadOnly = Boolean(ownerId);
  const list = isReadOnly
    ? owner?.lists?.find((item) => item.id === listId)
    : lists.find((item) => item.id === listId);
  const [editing, setEditing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const [title, setTitle] = useState(list?.title ?? "");
  const [bio, setBio] = useState(list?.bio ?? "");

  if (!list) return null;

  const saveEdit = () => {
    updateList(list.id, title, bio);
    setEditing(false);
  };

  const confirmDelete = () => {
    deleteList(list.id);
    router.replace("/profil");
  };

  const shareList = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: list.title,
          text: list.bio,
          url: window.location.href,
        });
        setShareStatus("Liste partagée.");
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus("Lien copié.");
      } else {
        setShareStatus("Le partage n’est pas disponible sur cet appareil.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareStatus("Impossible de partager cette liste.");
    }
  };

  return (
    <div className="relative min-h-full px-5 pb-8 pt-5">
      {editing && !isReadOnly && (
        <button
          type="button"
          aria-label="Enregistrer la liste"
          onClick={saveEdit}
          className="absolute right-5 top-5 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-action-main"
        >
          <img src="/icons/check.svg" alt="" width="18" height="18" />
        </button>
      )}

      <header className="flex flex-col items-center text-center">
        <Link
          href={owner ? `/amis/${owner.id}` : "/profil"}
          aria-label="Retour au profil"
          className="glass-circle absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full"
        >
          <img
            src="/icons/arrow.svg"
            alt=""
            width="10"
            height="16"
            className="rotate-180"
          />
        </Link>
        <VinylDisc coverUrl={list.albums[0]?.coverUrl} />

        {editing ? (
          <div className="mt-5 w-full space-y-3">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              aria-label="Nom de la liste"
              placeholder="Nom de la liste"
              className="w-full bg-transparent text-center font-display text-[32px] leading-tight text-bg-light outline-none placeholder:text-bg-light/40"
            />
            <input
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              aria-label="Description de la liste"
              placeholder="bio"
              className="w-full bg-transparent text-center text-sm text-bg-light/75 outline-none placeholder:text-bg-light/40"
            />
          </div>
        ) : (
          <>
            <h1 className="mt-5 font-display text-[32px] leading-tight text-bg-light">
              {list.title}
            </h1>
            <p className="mt-2 text-sm text-bg-light/75">
              {list.bio || "bio"}
            </p>
            <div className="mt-5 flex items-center gap-3">
              {!isReadOnly && (
                <button
                  type="button"
                  aria-label="Modifier la liste"
                  onClick={() => {
                    setTitle(list.title);
                    setBio(list.bio);
                    setEditing(true);
                  }}
                  className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light"
                >
                  <EditIcon />
                </button>
              )}
              <button
                type="button"
                aria-label="Partager la liste"
                onClick={shareList}
                className="glass-circle flex h-10 w-10 items-center justify-center rounded-full"
              >
                <img src="/icons/partage.svg" alt="" width="18" height="18" />
              </button>
              {!isReadOnly && (
                <button
                  type="button"
                  aria-label={`Supprimer la liste ${list.title}`}
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="glass-circle flex h-10 w-10 items-center justify-center rounded-full"
                >
                  <img src="/icons/poubelle.svg" alt="" width="16" height="18" />
                </button>
              )}
            </div>
            {shareStatus && (
              <p role="status" className="mt-2 text-xs text-bg-light/70">
                {shareStatus}
              </p>
            )}
          </>
        )}
      </header>

      {list.albums.length === 0 && !editing ? (
        <div className="mt-8 text-center">
          <p className="text-sm text-bg-light/65">Cette liste ne contient pas encore d’album.</p>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setPickerOpen(true);
              }}
              className="mt-4 rounded-full bg-action-main px-5 py-2.5 text-sm text-bg-light"
            >
              Ajouter un album
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-3 gap-[5px]">
          {editing && !isReadOnly && (
            <button
              type="button"
              aria-label="Ajouter un album à la liste"
              onClick={() => setPickerOpen(true)}
              className="flex aspect-square items-center justify-center rounded-[28px] bg-[#dfe2e7] text-text-form"
            >
              <PlusMark />
            </button>
          )}
          {list.albums.map((album) => (
            <div key={album.id} className="relative min-w-0">
              <AlbumCard album={album} variant="minimal" />
              {editing && !isReadOnly && (
                <button
                  type="button"
                  aria-label={`Retirer ${album.title} de la liste`}
                  onClick={() => toggleAlbumInList(list.id, album)}
                  className="glass-circle absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full"
                >
                  <img src="/icons/croix.svg" alt="" width="12" height="12" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {pickerOpen && !isReadOnly && (
        <AlbumPickerModal
          onClose={() => setPickerOpen(false)}
          onSelect={(album) => {
            toggleAlbumInList(list.id, album);
            setPickerOpen(false);
          }}
        />
      )}
      {deleteConfirmOpen && !isReadOnly && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 px-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setDeleteConfirmOpen(false);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-list-title"
            aria-describedby="delete-list-description"
            className="w-full max-w-[353px] rounded-[28px] border border-white/15 bg-bg-dark p-5"
          >
            <h2 id="delete-list-title" className="font-display text-xl text-bg-light">
              Supprimer cette liste ?
            </h2>
            <p id="delete-list-description" className="mt-3 text-sm leading-6 text-bg-light/70">
              « {list.title} » et son contenu seront retirés de ton profil. Les albums de ta
              bibliothèque ne seront pas supprimés.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="flex-1 rounded-full border border-white/20 px-4 py-3 text-sm text-bg-light"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 rounded-full bg-action-error px-4 py-3 text-sm font-medium text-white"
              >
                Supprimer
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function VinylDisc({ coverUrl }: { coverUrl?: string }) {
  return (
    <div
      className="relative flex h-[200px] w-[200px] items-center justify-center rounded-full border border-white/15"
      style={{
        background:
          "radial-gradient(circle at center, #555 0 2%, #1b1b1b 3% 15%, transparent 16%), repeating-radial-gradient(circle at center, #242424 0 1px, #080808 2px 4px, #1b1b1b 5px 6px, #050505 7px 10px)",
      }}
    >
      <div className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full border-[6px] border-[#414141] bg-[#555]">
        {coverUrl && <img src={coverUrl} alt="" className="h-full w-full object-cover" />}
      </div>
      <span className="absolute h-2 w-2 rounded-full border border-white/60 bg-bg-dark" />
    </div>
  );
}

function AlbumPickerModal({
  onClose,
  onSelect,
}: {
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
          throw new Error(data.error ?? "La recherche est indisponible pour le moment.");
        }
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
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-list-album-title"
        className="flex max-h-[85vh] w-full max-w-[393px] flex-col rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="add-list-album-title" className="font-display text-[22px] text-text-main">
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
          placeholder="Rechercher un album"
          aria-label="Rechercher un album"
          className="h-11 w-full rounded-full bg-[#ffdbea] px-4 text-sm text-text-form outline-none placeholder:text-text-form/85"
        />
        <div className="no-scrollbar mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {loading && <p className="py-3 text-center text-sm text-bg-light/70">Recherche en cours...</p>}
          {error && <p role="alert" className="py-3 text-center text-sm text-action-error">{error}</p>}
          {!query.trim() && <p className="py-3 text-center text-sm text-bg-light/60">Recherche un album à ajouter à ta liste.</p>}
          {query.trim() && !loading && !error && albums.length === 0 && (
            <p className="py-3 text-center text-sm text-bg-light/60">Aucun album trouvé.</p>
          )}
          {albums.map((album) => (
            <button
              key={album.id}
              type="button"
              onClick={() => onSelect(album)}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/5"
            >
              <img src={album.coverUrl} alt="" className="h-12 w-12 rounded-xl object-cover" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-bg-light">{album.title}</span>
                <span className="block truncate text-xs text-bg-light/60">{album.artistName}</span>
              </span>
              <img src="/icons/plus.svg" alt="" width="16" height="16" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
