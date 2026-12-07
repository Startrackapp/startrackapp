"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { AlbumCard } from "@/components/ui/AlbumCard";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { PlusMark } from "@/components/ui/PlusMark";
import { EditIcon } from "@/components/ui/EditIcon";
import { SettingsIcon } from "@/components/ui/SettingsIcon";
import { useStartrack } from "@/lib/store";
import { getProfileTheme } from "@/lib/profile-theme";
import { AddCollectionAlbumModal } from "@/components/features/profile/AddCollectionAlbumModal";
import { AlbumSearchModal } from "@/components/features/profile/AlbumSearchModal";
import { ReviewModal } from "@/components/features/album/ReviewModal";
import type { AlbumSummary, CollectionEntry, Review } from "@/types/startrack";

type ProfileTab = "profil" | "activite" | "collection";
const PROFILE_SLOTS = [0, 1, 2, 3];

export default function ProfilPage() {
  const {
    profile,
    friends,
    followedArtists,
    trackedAlbums,
    lists,
    reviews,
    collection,
    toggleCollection,
    updateProfile,
    createList,
    deleteReview,
  } = useStartrack();
  const [tab, setTab] = useState<ProfileTab>("profil");
  const [addingAlbum, setAddingAlbum] = useState(false);
  const [addingTopAlbum, setAddingTopAlbum] = useState(false);
  const [topAlbumError, setTopAlbumError] = useState("");
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [newListOpen, setNewListOpen] = useState(false);
  const [newListTitle, setNewListTitle] = useState("");
  const [newListBio, setNewListBio] = useState("");
  const [deleteReviewConfirm, setDeleteReviewConfirm] = useState<Review | null>(null);

  const topAlbums =
    profile.topAlbums ??
    Object.values(trackedAlbums)
      .map((e) => e.album)
      .slice(0, 4);
  const topArtists = profile.topArtists ?? followedArtists;
  const myReviews = reviews.filter((r) => r.authorHandle === profile.handle);
  const profileTheme = getProfileTheme(profile);
  const profileIconButtonStyle: CSSProperties = {
    color: profileTheme.textColor,
    background: `linear-gradient(135deg, color-mix(in srgb, ${profileTheme.textColor} 22%, transparent) 0%, color-mix(in srgb, ${profileTheme.primaryColor} 88%, transparent) 100%)`,
    borderColor: `color-mix(in srgb, ${profileTheme.textColor} 38%, transparent)`,
  };
  const profileTabStyle = (active: boolean): CSSProperties => ({
    color: profileTheme.textColor,
    backgroundColor: active
      ? `color-mix(in srgb, ${profileTheme.primaryColor} 75%, ${profileTheme.textColor} 25%)`
      : "transparent",
    borderColor: active
      ? profileTheme.textColor
      : `color-mix(in srgb, ${profileTheme.textColor} 25%, transparent)`,
  });
  const collectionTiles: (CollectionEntry | null)[] = [...collection, null];
  const collectionRows: (CollectionEntry | null)[][] = [];

  for (let index = 0; index < collectionTiles.length; index += 3) {
    collectionRows.push(collectionTiles.slice(index, index + 3));
  }

  const handleCreateList = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newListTitle.trim()) return;
    createList(newListTitle, newListBio);
    setNewListTitle("");
    setNewListBio("");
    setNewListOpen(false);
  };

  return (
    <>
    <MobileShell
      showTopBar={false}
      noPadding
      backgroundColor={profileTheme.primaryColor}
    >
      <div className="min-h-screen" style={profileTheme.style}>
      <div>
        {/* Header matching Profil · Mobile */}
        <div className="relative h-[205px] w-full overflow-hidden bg-gradient-to-b from-bg-dark via-[#b8b5a9] to-bg-dark">
          {profile.bannerUrl && (
            <img
              src={profile.bannerUrl}
              alt="Bannière"
              className="w-full h-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-bg-dark" />
          <div className="absolute right-5 top-4 flex gap-2">
            <Link
              href="/profil/modifier"
              aria-label="Modifier le profil"
              className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light"
              style={profileIconButtonStyle}
            >
              <EditIcon />
            </Link>
            <Link
              href="/profil/parametres"
              aria-label="Paramètres"
              className="glass-circle flex h-10 w-10 items-center justify-center rounded-full text-bg-light"
              style={profileIconButtonStyle}
            >
              <SettingsIcon />
            </Link>
          </div>
        </div>

        <div className="relative z-10 -mt-[120px] px-5">
          {/* Avatar + Pseudo */}
          <div className="-ml-1 flex min-h-[109px] items-start gap-4">
            <div className="h-[102px] w-[102px] shrink-0 overflow-hidden rounded-full bg-[#dfe2e7]">
              <FriendAvatar
                friend={{
                  name: profile.username,
                  handle: profile.handle,
                  avatarUrl: profile.avatarUrl ?? "",
                }}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1 pt-6">
              <h1 className="truncate font-display text-[30px] leading-none text-bg-light">
                {profile.username}
              </h1>
              <p className="text-xs text-bg-light/70">{profile.handle}</p>
              <p className="text-xs text-bg-light/85">
                <Link
                  href="/amis"
                  className="hover:underline"
                  style={{ color: profileTheme.textColor }}
                >
                  {friends.length} amis
                </Link>
              </p>
              <p className="line-clamp-3 text-xs leading-5 text-bg-light/85">
                {profile.bio}
              </p>
            </div>
          </div>

          {/* 3 Tab pills matching Profil · Mobile */}
          <div className="mt-6 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTab("profil")}
              aria-label="Vue profil"
              className="flex h-[38px] items-center justify-center rounded-full border px-3.5 text-xs cursor-pointer"
              style={profileTabStyle(tab === "profil")}
            >
              <svg
                aria-hidden="true"
                width="13"
                height="16"
                viewBox="0 0 13 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9.25 4a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM1 14.5a5.25 5.25 0 0 1 10.5 0H1Z" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setTab("activite")}
              className="h-[38px] rounded-full border px-4 text-xs cursor-pointer"
              style={profileTabStyle(tab === "activite")}
            >
              Activité
            </button>
            <button
              type="button"
              onClick={() => setTab("collection")}
              className="h-[38px] rounded-full border px-4 text-xs cursor-pointer"
              style={profileTabStyle(tab === "collection")}
            >
              Collection
            </button>
          </div>

          {tab === "profil" && (
            <div className="mt-4 pb-4">
              <section className="space-y-2.5">
                <h2 className="font-display text-[22px] text-bg-light">
                  Top artistes
                </h2>
                <div className="grid grid-cols-4 gap-2.5">
                  {PROFILE_SLOTS.map((slot) => {
                    const artist = topArtists[slot];
                    return artist ? (
                      <Link
                        key={artist.id}
                        href={`/artiste/${artist.id}`}
                        className="flex min-w-0 flex-col items-center gap-1"
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-full bg-[#dfe2e7]">
                          <img
                            src={artist.pictureUrl}
                            alt={artist.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="w-full truncate text-center text-[11px] text-bg-light/85">
                          {artist.name}
                        </span>
                      </Link>
                    ) : (
                      <Link
                        key={`empty-artist-${slot}`}
                        href="/profil/modifier"
                        aria-label="Ajouter un artiste"
                        className="flex min-w-0 flex-col items-center gap-1"
                      >
                        <div className="glass-surface flex aspect-square w-full items-center justify-center rounded-full">
                          <PlusMark />
                        </div>
                        <span className="w-full truncate text-center text-[11px] text-bg-light/85">
                          Ajouter un artiste
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>

              <section className="mt-2 space-y-[13px]">
                <h2 className="font-display text-[22px] text-bg-light">
                  Top albums
                </h2>
                <div className="grid grid-cols-4 gap-2.5">
                  {PROFILE_SLOTS.map((slot) => {
                    const album = topAlbums[slot];
                    return album ? (
                      <AlbumCard
                        key={album.id}
                        album={album}
                        variant="minimal"
                        showCompletedBadge={false}
                      />
                    ) : (
                      <button
                        key={`empty-album-${slot}`}
                        type="button"
                        onClick={() => {
                          setTopAlbumError("");
                          setAddingTopAlbum(true);
                        }}
                        aria-label="Ajouter un album"
                        className="block min-w-0 text-left"
                      >
                        <div className="glass-surface flex aspect-square w-full items-center justify-center rounded-[22px]">
                          <PlusMark />
                        </div>
                        <p className="mt-1.5 w-full truncate text-center text-[11px] text-bg-light/90">
                          Ajouter un album
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="mt-[6px] space-y-2.5">
                <h2 className="font-display text-[22px] text-bg-light">
                  Listes
                </h2>

                <div className="grid grid-cols-3 gap-2">
                  {lists.map((list) => {
                    const cover = list.albums[0]?.coverUrl;
                    return (
                      <Link
                        key={list.id}
                        href={`/listes/${list.id}`}
                        className="group flex min-w-0 flex-col items-center gap-1.5"
                      >
                        <div
                          className="relative flex aspect-square w-full items-center justify-center rounded-full border border-white/10 transition-transform group-hover:rotate-12"
                          style={{
                            background:
                              "radial-gradient(circle at center, #555 0 2%, #1b1b1b 3% 15%, transparent 16%), repeating-radial-gradient(circle at center, #242424 0 1px, #080808 2px 4px, #1b1b1b 5px 6px, #050505 7px 10px)",
                          }}
                        >
                          <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border-2 border-bg-light/60 bg-text-main/40">
                            {cover && (
                              <img src={cover} alt={list.title} className="h-full w-full object-cover" />
                            )}
                          </div>
                          <div className="absolute h-2 w-2 rounded-full border border-white/60 bg-bg-dark" />
                        </div>
                        <span className="w-full truncate text-center text-[11px] text-bg-light/90">
                          {list.title}
                        </span>
                      </Link>
                    );
                  })}
                  <button
                    type="button"
                    aria-label="Créer une liste"
                    onClick={() => setNewListOpen(true)}
                    className="flex min-w-0 flex-col items-center gap-1.5"
                  >
                    <div
                      className="relative flex aspect-square w-full items-center justify-center rounded-full border border-white/10"
                      style={{
                        background:
                          "radial-gradient(circle at center, #555 0 2%, #1b1b1b 3% 15%, transparent 16%), repeating-radial-gradient(circle at center, #242424 0 1px, #080808 2px 4px, #1b1b1b 5px 6px, #050505 7px 10px)",
                      }}
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-bg-light/60 bg-bg-dark">
                        <PlusMark />
                      </div>
                    </div>
                    <span className="w-full truncate text-center text-[11px] text-bg-light/90">
                      Ajouter une liste
                    </span>
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === "activite" && (
            <div className="mt-4 space-y-2.5 pb-4">
              {myReviews.length === 0 ? (
                <p className="text-xs text-bg-light/60">
                  Tu n&apos;as pas encore publié de note ou review.
                </p>
              ) : (
                myReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="relative flex h-[116px] items-center gap-2.5 rounded-[30px] border border-bg-light/30 bg-bg-dark p-2.5"
                  >
                    <Link
                      href={`/album/${rev.album.id}`}
                      className="h-[90px] w-[90px] shrink-0"
                    >
                      <img
                        src={rev.album.coverUrl}
                        alt={rev.album.title}
                        className="h-[90px] w-[90px] shrink-0 rounded-[26px] border border-white/10 object-cover"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5">
                      <div className="flex min-w-0 items-start justify-between gap-1">
                        <Link
                          href={`/album/${rev.album.id}`}
                          className="min-w-0 flex-1"
                        >
                          <p className="truncate text-sm leading-tight text-bg-light">
                            {rev.album.title}
                          </p>
                          <p className="truncate text-[10px] leading-tight text-action-main">
                            {rev.album.artistName}
                          </p>
                        </Link>
                        <div className="flex shrink-0 items-center gap-1 pt-0.5">
                          <div
                            className="flex items-center gap-1"
                            role="img"
                            aria-label={`Note : ${Math.round(rev.rating * 2)} sur 10`}
                          >
                            <span className="text-[11px] leading-none text-[#f3d529]">
                              ★
                            </span>
                            <span className="text-[10px] leading-none text-bg-light">
                              {Math.round(rev.rating * 2)}/10
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex min-w-0 items-center justify-between gap-2">
                        <Link
                          href={`/album/${rev.album.id}`}
                          className="line-clamp-2 min-w-0 flex-1 text-[10px] leading-[1.3] text-bg-light/70"
                        >
                          {rev.targetTrackTitle && (
                            <span className="mr-1 inline-flex max-w-full items-center gap-1 rounded-full border border-text-main/35 bg-text-main/10 px-1.5 py-0.5 align-middle text-[9px] text-text-main">
                              <span aria-hidden="true">♫</span>
                              <span className="truncate">{rev.targetTrackTitle}</span>
                            </span>
                          )}
                          {rev.comment}
                        </Link>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Modifier l'avis sur ${rev.album.title}`}
                            onClick={() => setEditingReview(rev)}
                            className="glass-circle flex h-8 w-8 items-center justify-center rounded-full"
                            style={profileIconButtonStyle}
                          >
                            <EditIcon size={18} strokeWidth={2.5} />
                          </button>
                          <button
                            type="button"
                            aria-label={`Supprimer l'avis sur ${rev.album.title}`}
                            onClick={() => setDeleteReviewConfirm(rev)}
                            className="glass-circle flex h-8 w-8 items-center justify-center rounded-full"
                            style={profileIconButtonStyle}
                          >
                            <img src="/icons/poubelle.svg" alt="" width="15" height="17" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "collection" && (
            <div className="mt-4 space-y-4 pb-4">
              {collectionRows.map((row, rowIndex) => (
                <div key={rowIndex} className="space-y-1">
                  <div className="grid grid-cols-3 gap-x-5">
                    {row.map((item, itemIndex) =>
                      item ? (
                        <div
                          key={`${item.album.id}-${item.format}`}
                          className="relative"
                        >
                          <Link
                            href={`/album/${item.album.id}`}
                            aria-label={`${item.album.title} par ${item.album.artistName}`}
                            className="block aspect-square overflow-hidden bg-bg-dark"
                          >
                            <img
                              src={item.album.coverUrl}
                              alt={item.album.title}
                              className="h-full w-full object-cover"
                            />
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              toggleCollection(item.album, item.format)
                            }
                            aria-label={`Retirer ${item.album.title} de la collection`}
                            className="absolute -right-1.5 -top-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-bg-light/40 bg-bg-dark/90 cursor-pointer text-bg-light"
                          >
                            <svg
                              aria-hidden="true"
                              width="12"
                              height="12"
                              viewBox="0 0 12 12"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                            >
                              <path d="M1 11 11 1M1 1l10 10" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <button
                          key={`add-album-${rowIndex}-${itemIndex}`}
                          type="button"
                          aria-label="Ajouter un album à ma collection"
                          onClick={() => setAddingAlbum(true)}
                          className="flex aspect-square items-center justify-center bg-bg-dark"
                        >
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-bg-light/70 text-bg-light/70">
                            <svg
                              aria-hidden="true"
                              width="14"
                              height="14"
                              viewBox="0 0 18 18"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M9 1v16M17 9H1" />
                            </svg>
                          </span>
                        </button>
                      )
                    )}
                  </div>
                  <div className="h-[3px] rounded-full bg-bg-light" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      </div>
    </MobileShell>
    {addingAlbum && (
      <AddCollectionAlbumModal
        collection={collection}
        onClose={() => setAddingAlbum(false)}
        onAdd={(album, format) => {
          toggleCollection(album, format);
          setAddingAlbum(false);
        }}
      />
    )}
    {topAlbumError && (
      <p role="alert" className="fixed bottom-24 left-5 right-5 z-[80] rounded-2xl bg-bg-dark p-3 text-xs text-action-error">
        {topAlbumError}
      </p>
    )}
    {addingTopAlbum && (
      <AlbumSearchModal
        selectedAlbumIds={topAlbums.map((album) => album.id)}
        onClose={() => setAddingTopAlbum(false)}
        onSelect={(album: AlbumSummary) => {
          void updateProfile({ topAlbums: [...topAlbums, album] })
            .then(() => setAddingTopAlbum(false))
            .catch((error: unknown) => {
              setTopAlbumError(
                error instanceof Error
                  ? error.message
                  : "Impossible d’ajouter cet album au profil.",
              );
            });
        }}
      />
    )}
    {newListOpen && (
      <div
        className="fixed inset-0 z-[60] flex items-end justify-center bg-black/70 backdrop-blur-sm"
        onClick={(event) => {
          if (event.target === event.currentTarget) setNewListOpen(false);
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-list-title"
          className="w-full max-w-[393px] rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 id="create-list-title" className="font-display text-[22px] text-text-main">
              Nouvelle liste
            </h2>
            <button
              type="button"
              aria-label="Fermer"
              onClick={() => setNewListOpen(false)}
              className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
            >
              <img src="/icons/croix.svg" alt="" width="12" height="12" />
            </button>
          </div>
          <form onSubmit={handleCreateList} className="space-y-3">
            <input
              autoFocus
              value={newListTitle}
              onChange={(event) => setNewListTitle(event.target.value)}
              placeholder="Nom de la liste"
              aria-label="Nom de la liste"
              required
              className="h-11 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none placeholder:text-text-form/80"
            />
            <input
              value={newListBio}
              onChange={(event) => setNewListBio(event.target.value)}
              placeholder="Bio"
              aria-label="Bio de la liste"
              className="h-11 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none placeholder:text-text-form/80"
            />
            <button
              type="submit"
              className="h-12 w-full rounded-full bg-action-main text-sm text-bg-light"
            >
              Créer la liste
            </button>
          </form>
        </section>
      </div>
    )}
    {editingReview && (
      <ReviewModal
        key={editingReview.id}
        album={editingReview.album}
        tracks={[]}
        open
        onClose={() => setEditingReview(null)}
        review={editingReview}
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
            Cette action supprimera définitivement ta note sur {deleteReviewConfirm.album.title}.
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
    </>
  );
}