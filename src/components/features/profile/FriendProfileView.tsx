"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";
import { getProfileTheme } from "@/lib/profile-theme";
import type {
  AlbumSummary,
  CollectionEntry,
  ArtistSummary,
  Review,
} from "@/types/startrack";

type ProfileTab = "profil" | "activite" | "collection";

export function FriendProfileView({ friendId }: { friendId: string }) {
  const { friends, friendRequests, reviews, refreshFriendProfile } = useStartrack();
  const [tab, setTab] = useState<ProfileTab>("profil");

  const friend =
    friends.find((item) => item.id === friendId) ??
    friendRequests.find((request) => request.sender.id === friendId)?.sender;
  const profileTheme = getProfileTheme(friend ?? {});
  const friendReviews = reviews.filter(
    (review) =>
      review.authorId === friendId ||
      (!review.authorId && review.authorHandle === friend?.handle),
  );
  const topArtists: ArtistSummary[] = friend?.topArtists ?? [];
  const topAlbums: AlbumSummary[] =
    friend?.topAlbums?.length
      ? friend.topAlbums.slice(0, 4)
      : friendReviews.slice(0, 4).map((review) => review.album);
  const collection = [...(friend?.collection ?? [])].sort((a, b) =>
    b.addedAt.localeCompare(a.addedAt),
  );

  useEffect(() => {
    let refreshing = false;
    const refresh = () => {
      if (document.visibilityState !== "visible" || refreshing) return;
      refreshing = true;
      void refreshFriendProfile(friendId)
        .catch(() => undefined)
        .finally(() => {
          refreshing = false;
        });
    };

    refresh();
    const intervalId = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [friendId, refreshFriendProfile]);

  if (!friend) {
    return (
      <p className="px-5 pt-8 text-sm text-bg-light/70">
        Ce profil est introuvable.
      </p>
    );
  }

  return (
    <div style={profileTheme.style}>
      <div
        className="relative h-[205px] w-full overflow-hidden bg-gradient-to-b from-bg-light via-[#b8b5a9] to-bg-dark"
        style={{ backgroundColor: profileTheme.primaryColor }}
      >
        <Link
          href="/amis"
          aria-label="Retour à mes amis"
          className="glass-circle absolute left-5 top-4 flex h-10 w-10 items-center justify-center rounded-full"
        >
          <img
            src="/icons/arrow.svg"
            alt=""
            width="10"
            height="16"
            className="rotate-180"
          />
        </Link>
        {friend.bannerUrl && (
          <img
            src={friend.bannerUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-bg-dark" />
        <Link
          href={`/messages/${friend.id}`}
          aria-label="Envoyer un message"
          className="glass-circle absolute right-5 top-4 flex h-10 w-10 items-center justify-center rounded-full"
        >
          <img src="/icons/message.svg" alt="" width="20" height="20" />
        </Link>
      </div>

      <div className="relative z-10 -mt-[120px] px-5">
        <div className="-ml-1 flex min-h-[109px] items-start gap-4">
          <FriendAvatar
            friend={friend}
            className="h-[102px] w-[102px] shrink-0 rounded-full object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1 pt-6">
            <h1 className="truncate font-display text-[30px] leading-none text-bg-light">
              {friend.name}
            </h1>
            <p className="text-xs text-bg-light/70">{friend.handle}</p>
            <p className="line-clamp-3 text-xs leading-5 text-bg-light/85">
              {friend.bio}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setTab("profil")}
            aria-label="Vue profil"
            aria-pressed={tab === "profil"}
            className={`flex h-[38px] items-center justify-center rounded-full border px-3.5 ${
              tab === "profil"
                ? "border-white/40 bg-white/20 text-bg-light"
                : "border-white/25 text-bg-light/75"
            }`}
          >
            <img src="/icons/user.svg" alt="" width="13" height="16" />
          </button>
          <button
            type="button"
            onClick={() => setTab("activite")}
            aria-pressed={tab === "activite"}
            className={`h-[38px] rounded-full border px-4 text-xs ${
              tab === "activite"
                ? "border-white/40 bg-white/20 text-bg-light"
                : "border-white/25 text-bg-light/75"
            }`}
          >
            Activité
          </button>
          <button
            type="button"
            onClick={() => setTab("collection")}
            aria-pressed={tab === "collection"}
            className={`h-[38px] rounded-full border px-4 text-xs ${
              tab === "collection"
                ? "border-white/40 bg-white/20 text-bg-light"
                : "border-white/25 text-bg-light/75"
            }`}
          >
            Collection
          </button>
        </div>

        {tab === "profil" && (
          <div className="mt-4 space-y-4 pb-4">
            <section className="space-y-2.5">
              <h2 className="font-display text-[22px] text-bg-light">
                Top artistes
              </h2>
              {topArtists.length > 0 ? (
                <div className="grid grid-cols-4 gap-2.5">
                  {topArtists.map((artist) => (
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
                  ))}
                </div>
              ) : (
                <p className="text-xs text-bg-light/60">
                  Aucun artiste favori pour le moment.
                </p>
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="font-display text-[22px] text-bg-light">
                Top albums
              </h2>
              {topAlbums.length > 0 ? (
                <div className="grid grid-cols-4 gap-2.5">
                  {topAlbums.map((album) => (
                    <FriendAlbumCard key={album.id} album={album} />
                  ))}
                </div>
              ) : (
                <p className="text-xs text-bg-light/60">
                  Aucun album favori pour le moment.
                </p>
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="font-display text-[22px] text-bg-light">Listes</h2>
              {(friend.lists ?? []).length > 0 ? (
                <div className="space-y-3">
                  {(friend.lists ?? []).map((list) => (
                    <article
                      key={list.id}
                      className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-3"
                    >
                      <h3 className="font-display text-base text-bg-light">
                        {list.title}
                      </h3>
                      {list.bio && (
                        <p className="text-xs leading-5 text-bg-light/70">
                          {list.bio}
                        </p>
                      )}
                      {list.albums.length > 0 ? (
                        <div className="grid grid-cols-4 gap-2">
                          {list.albums.map((album) => (
                            <Link
                              key={album.id}
                              href={`/album/${album.id}`}
                              aria-label={`${album.title} par ${album.artistName}`}
                              className="block min-w-0"
                            >
                              <img
                                src={album.coverUrl}
                                alt=""
                                className="aspect-square w-full rounded-xl object-cover"
                              />
                              <span className="mt-1 block truncate text-center text-[10px] text-bg-light/80">
                                {album.title}
                              </span>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-bg-light/55">
                          Cette liste ne contient pas encore d’album.
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-bg-light/60">
                  Aucune liste publique pour le moment.
                </p>
              )}
            </section>
          </div>
        )}

        {tab === "activite" && (
          <div className="mt-4 space-y-2.5 pb-4">
            {friendReviews.length === 0 ? (
              <p className="text-xs text-bg-light/60">
                Aucune activité récente.
              </p>
            ) : (
              friendReviews.map((review) => (
                <FriendReviewCard key={review.id} review={review} />
              ))
            )}
          </div>
        )}

        {tab === "collection" && (
          <div className="mt-4 pb-4">
            {collection.length > 0 ? (
              <div className="grid grid-cols-3 gap-2.5">
                {collection.map((entry) => (
                  <FriendCollectionCard key={`${entry.album.id}-${entry.format}`} entry={entry} />
                ))}
              </div>
            ) : (
              <p className="text-xs text-bg-light/60">
                Aucun album dans sa collection publique.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function FriendAlbumCard({ album }: { album: AlbumSummary }) {
  return (
    <Link href={`/album/${album.id}`} className="block min-w-0">
      <div className="aspect-square w-full overflow-hidden rounded-[22px] bg-[#2f2f2f]">
        <img
          src={album.coverUrl}
          alt={album.title}
          className="h-full w-full object-cover"
        />
      </div>
      <p className="mt-1.5 truncate text-center text-[11px] text-bg-light/90">
        {album.title}
      </p>
    </Link>
  );
}

function FriendCollectionCard({ entry }: { entry: CollectionEntry }) {
  return (
    <div className="min-w-0">
      <FriendAlbumCard album={entry.album} />
      <p className="mt-1 truncate text-center text-[10px] text-bg-light/60">
        {entry.format === "vinyl" ? "Vinyle" : "CD"}
      </p>
    </div>
  );
}

function FriendReviewCard({ review }: { review: Review }) {
  return (
    <Link
      href={`/album/${review.album.id}`}
      className="flex h-[116px] items-center gap-2.5 rounded-[30px] border border-[#edcbd9] bg-[#222] p-2.5"
    >
      <img
        src={review.album.coverUrl}
        alt={review.album.title}
        className="h-[90px] w-[90px] shrink-0 rounded-[26px] border border-white/10 object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5">
        <div className="flex min-w-0 items-start justify-between gap-1">
          <div className="min-w-0">
            <p className="truncate text-sm leading-tight text-bg-light">
              {review.album.title}
            </p>
            <p className="truncate text-[10px] leading-tight text-action-main">
              {review.album.artistName}
            </p>
          </div>
          <div
            className="flex shrink-0 items-center gap-1 pt-0.5"
            role="img"
            aria-label={`Note : ${Math.round(review.rating * 2)} sur 10`}
          >
            <span className="text-[11px] leading-none text-[#f3d529]">★</span>
            <span className="text-[10px] leading-none text-bg-light">
              {Math.round(review.rating * 2)}/10
            </span>
          </div>
        </div>
        <p className="line-clamp-3 text-[10px] leading-[1.3] text-bg-light/70">
          {review.targetTrackTitle && (
            <span className="mr-1 inline-flex max-w-full items-center gap-1 rounded-full border border-text-main/35 bg-text-main/10 px-1.5 py-0.5 align-middle text-[9px] text-text-main">
              <span aria-hidden="true">♫</span>
              <span className="truncate">{review.targetTrackTitle}</span>
            </span>
          )}
          {review.comment}
        </p>
      </div>
    </Link>
  );
}
