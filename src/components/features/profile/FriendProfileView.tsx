"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";
import type {
  AlbumSummary,
  ArtistDetail,
  ArtistSummary,
  Review,
} from "@/types/startrack";

type ProfileTab = "profil" | "activite" | "collection";

export function FriendProfileView({ friendId }: { friendId: string }) {
  const { friends, friendRequests, reviews } = useStartrack();
  const [tab, setTab] = useState<ProfileTab>("profil");
  const [artistResult, setArtistResult] = useState<{
    key: string;
    artists?: ArtistSummary[];
    error?: string;
  }>({ key: "" });

  const friend =
    friends.find((item) => item.id === friendId) ??
    friendRequests.find((request) => request.sender.id === friendId)?.sender;
  const friendReviews = reviews.filter(
    (review) => review.authorHandle === friend?.handle,
  );
  const artistIdsKey = [
    ...new Set(
      friendReviews
        .map((review) => review.album.artistId)
        .filter((artistId) => artistId && artistId !== "0"),
    ),
  ]
    .slice(0, 4)
    .join(",");
  const artistsLoading = Boolean(
    artistIdsKey && artistResult.key !== artistIdsKey,
  );
  const topArtists =
    artistResult.key === artistIdsKey ? artistResult.artists ?? [] : [];
  const artistsError =
    artistResult.key === artistIdsKey ? artistResult.error ?? "" : "";

  useEffect(() => {
    if (!artistIdsKey) return;

    const controller = new AbortController();
    const artistIds = artistIdsKey.split(",");

    const loadArtists = async () => {
      try {
        const artists = await Promise.all(
          artistIds.map(async (artistId) => {
            const response = await fetch(`/api/deezer/artist/${artistId}`, {
              signal: controller.signal,
            });
            const data = (await response.json()) as ArtistDetail & {
              error?: string;
            };
            if (!response.ok || data.error) {
              throw new Error(data.error ?? "Impossible de charger cet artiste.");
            }
            return data;
          }),
        );
        setArtistResult({ key: artistIdsKey, artists });
      } catch (error) {
        if (controller.signal.aborted) return;
        setArtistResult({
          key: artistIdsKey,
          error:
            error instanceof Error
              ? error.message
              : "Impossible de charger les artistes.",
        });
      }
    };

    void loadArtists();
    return () => controller.abort();
  }, [artistIdsKey]);

  if (!friend) {
    return (
      <p className="px-5 pt-8 text-sm text-bg-light/70">
        Ce profil est introuvable.
      </p>
    );
  }

  return (
    <div>
      <div className="relative h-[205px] w-full overflow-hidden bg-gradient-to-b from-bg-light via-[#b8b5a9] to-bg-dark">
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
            className="h-[102px] w-[102px] shrink-0 rounded-full border-[3px] border-bg-dark object-cover"
          />
          <div className="min-w-0 flex-1 space-y-1 pt-6">
            <h1 className="truncate font-display text-[30px] leading-none text-bg-light">
              {friend.name}
            </h1>
            <p className="text-xs text-bg-light/70">{friend.handle}</p>
            <p className="truncate text-xs text-bg-light/85">{friend.bio}</p>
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
              {artistsLoading && (
                <p role="status" className="text-xs text-bg-light/60">
                  Chargement...
                </p>
              )}
              {artistsError && (
                <p role="alert" className="text-xs text-action-error">
                  {artistsError}
                </p>
              )}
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
                !artistsLoading &&
                !artistsError && (
                  <p className="text-xs text-bg-light/60">
                    Aucun artiste favori pour le moment.
                  </p>
                )
              )}
            </section>

            <section className="space-y-2.5">
              <h2 className="font-display text-[22px] text-bg-light">
                Top albums
              </h2>
              {friendReviews.length > 0 ? (
                <div className="grid grid-cols-4 gap-2.5">
                  {friendReviews.slice(0, 4).map((review) => (
                    <FriendAlbumCard
                      key={review.id}
                      album={review.album}
                    />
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
              <p className="text-xs text-bg-light/60">
                Aucune liste publique pour le moment.
              </p>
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
            <p className="text-xs text-bg-light/60">
              Aucun album dans sa collection publique.
            </p>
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
