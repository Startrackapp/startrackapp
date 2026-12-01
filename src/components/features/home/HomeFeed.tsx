"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { AlbumSummary, ArtistSummary } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { FriendActivityAlbumCard } from "@/components/features/activity/FriendActivityAlbumCard";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { AlbumCoverImage } from "@/components/ui/AlbumCoverImage";

interface HomeFeedProps {
  newReleases: AlbumSummary[];
  trending: AlbumSummary[];
  topArtists: ArtistSummary[];
}

function SectionTitle({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  const cls =
    "inline-flex items-center gap-1 text-[22px] leading-tight font-display";
  const style = {
    fontFamily: "var(--font-spicy-rice), serif",
    color: "#ff7bb3",
  };

  if (href) {
    return (
      <Link href={href} className={cls} style={style}>
        {children}
        <svg
          aria-hidden="true"
          width="9"
          height="14"
          viewBox="0 0 9 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m2 1 6 6-6 6" />
        </svg>
      </Link>
    );
  }
  return (
    <h2 className={cls} style={style}>
      {children}
    </h2>
  );
}

export function HomeFeed({
  newReleases,
  trending,
  topArtists,
}: HomeFeedProps) {
  const {
    profile,
    reviews,
    seedFromCatalog,
    ready,
    followedArtists,
    friends,
    trackedAlbums,
    listenlist,
    collection,
  } = useStartrack();
  const [recommendedAlbums, setRecommendedAlbums] = useState<AlbumSummary[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [personalizedReleases, setPersonalizedReleases] = useState<AlbumSummary[]>([]);
  const [releasesLoading, setReleasesLoading] = useState(true);

  const { artistIds, excludedAlbumIds } = useMemo(() => {
    const ownReviews = reviews.filter(
      (review) => review.authorHandle === profile.handle,
    );
    const trackedEntries = Object.values(trackedAlbums).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    const savedAlbums = [
      ...(profile.topAlbums ?? []),
      ...trackedEntries.map((entry) => entry.album),
      ...listenlist,
      ...collection.map((entry) => entry.album),
      ...ownReviews.map((review) => review.album),
    ];
    const albumsThatReflectTaste = [
      ...(profile.topAlbums ?? []),
      ...trackedEntries
        .filter((entry) => entry.status !== "dropped")
        .map((entry) => entry.album),
      ...listenlist,
      ...collection.map((entry) => entry.album),
      ...ownReviews
        .filter((review) => review.rating >= 4)
        .map((review) => review.album),
    ];
    const albumArtistIds = albumsThatReflectTaste.map((album) => album.artistId);
    const sourceArtistIds = [
      ...(profile.topArtists ?? []).map((artist) => artist.id),
      ...albumArtistIds.slice(0, 3),
      ...followedArtists.map((artist) => artist.id),
      ...albumArtistIds.slice(3),
    ];

    return {
      artistIds: Array.from(
        new Set(
          sourceArtistIds.filter(
            (id) => /^\d{1,15}$/.test(id) && Number(id) > 0,
          ),
        ),
      ).slice(0, 6),
      excludedAlbumIds: Array.from(
        new Set(
          savedAlbums
            .map((album) => album.id)
            .filter((id) => /^\d{1,15}$/.test(id)),
        ),
      ).slice(0, 250),
    };
  }, [collection, followedArtists, listenlist, profile, reviews, trackedAlbums]);

  useEffect(() => {
    seedFromCatalog([...newReleases, ...trending], topArtists);
  }, [newReleases, trending, topArtists, seedFromCatalog]);

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();
    const loadRecommendations = async () => {
      if (artistIds.length === 0) {
        setRecommendedAlbums([]);
        setRecommendationsError("");
        setRecommendationsLoading(false);
        return;
      }

      setRecommendationsLoading(true);
      setRecommendationsError("");
      try {
        const response = await fetch("/api/deezer/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ artistIds, excludedAlbumIds }),
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          albums?: AlbumSummary[];
          error?: string;
        };
        if (!response.ok || data.error) {
          throw new Error(
            data.error ?? "Impossible de charger tes recommandations.",
          );
        }
        if (!Array.isArray(data.albums)) {
          throw new Error("La réponse des recommandations est invalide.");
        }
        setRecommendedAlbums(data.albums);
      } catch (error) {
        if (controller.signal.aborted) return;
        setRecommendedAlbums([]);
        setRecommendationsError(
          error instanceof Error
            ? error.message
            : "Impossible de charger tes recommandations.",
        );
      } finally {
        if (!controller.signal.aborted) setRecommendationsLoading(false);
      }
    };

    void loadRecommendations();
    return () => controller.abort();
  }, [artistIds, excludedAlbumIds, ready]);

  useEffect(() => {
    if (!ready) return;

    const controller = new AbortController();
    const loadPersonalizedReleases = async () => {
      if (artistIds.length === 0) {
        setPersonalizedReleases([]);
        setReleasesLoading(false);
        return;
      }

      setReleasesLoading(true);
      try {
        const response = await fetch("/api/deezer/new-releases", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ artistIds }),
          signal: controller.signal,
        });
        const data = (await response.json()) as {
          albums?: AlbumSummary[];
        };
        setPersonalizedReleases(response.ok ? data.albums ?? [] : []);
      } catch (error) {
        if (!controller.signal.aborted) setPersonalizedReleases([]);
      } finally {
        if (!controller.signal.aborted) setReleasesLoading(false);
      }
    };

    void loadPersonalizedReleases();
    return () => controller.abort();
  }, [artistIds, ready]);

  const knownReleases =
    artistIds.length > 0
      ? personalizedReleases
      : newReleases;
  const heroAlbum = knownReleases[0];
  const subNewReleases = knownReleases.slice(1, 4);
  const friendHandles = new Set(friends.map((friend) => friend.handle));
  const friendReviews = reviews
    .filter((review) => friendHandles.has(review.authorHandle))
    .slice(0, 3);

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <SectionTitle href="/nouveautes">Nouveautés</SectionTitle>
        {!ready || releasesLoading ? (
          <div
            role="status"
            aria-label="Chargement des nouveautés"
            className="grid grid-cols-3 gap-[5px]"
          >
            <div className="col-span-3 h-[160px] animate-pulse rounded-[28px] bg-white/10" />
            <div className="col-span-3 grid grid-cols-3 gap-[5px]">
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={`release-loading-${index}`}
                  className="h-[160px] animate-pulse rounded-[28px] bg-white/10"
                />
              ))}
            </div>
          </div>
        ) : heroAlbum ? (
          <HomeAlbumCard album={heroAlbum} size="wide" details="overlay" />
        ) : (
          <p className="rounded-2xl bg-white/5 p-3 text-xs text-bg-light/70">
            Aucune nouveauté disponible pour le moment.
          </p>
        )}
        {subNewReleases.length > 0 && (
          <div className="grid grid-cols-3 gap-[5px]">
            {subNewReleases.map((album) => (
              <HomeAlbumCard
                key={album.id}
                album={album}
                size="poster"
                details="overlay"
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2.5">
        <SectionTitle>Recommandé pour moi</SectionTitle>
        <div>
          {!ready || recommendationsLoading ? (
            <div
              role="status"
              aria-label="Chargement des recommandations"
              className="grid grid-cols-3 gap-[5px]"
            >
              {Array.from({ length: 3 }, (_, index) => (
                <div
                  key={`recommendation-loading-${index}`}
                  className="aspect-square animate-pulse rounded-[28px] bg-white/10"
                />
              ))}
            </div>
          ) : recommendationsError ? (
            <p role="alert" className="rounded-2xl bg-action-error/10 p-3 text-xs text-action-error">
              {recommendationsError}
            </p>
          ) : recommendedAlbums.length > 0 ? (
            <div className="grid grid-cols-3 gap-[5px]">
              {recommendedAlbums.slice(0, 3).map((album) => (
                <HomeAlbumCard
                  key={album.id}
                  album={album}
                  size="square"
                  details="below"
                />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl bg-white/5 p-3 text-xs text-bg-light/70">
              {artistIds.length === 0
                ? "Ajoute des artistes favoris ou des albums à ta collection pour recevoir des recommandations adaptées à tes goûts."
                : "Aucune nouvelle recommandation pour le moment. Ajoute d’autres artistes ou albums à ta collection."}
            </p>
          )}
        </div>
      </section>

      {friendReviews.length > 0 && (
        <section className="space-y-1.5">
          <SectionTitle href="/activite">Activité de mes amis</SectionTitle>
          <div className="grid grid-cols-3 gap-[5px]">
            {friendReviews.map((review) => (
              <FriendActivityAlbumCard
                key={review.id}
                review={review}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2.5 pb-4">
        <SectionTitle>Tendances</SectionTitle>
        {trending.length > 0 ? (
          <div className="grid grid-cols-3 gap-[5px]">
            {trending.slice(0, 6).map((album) => (
              <HomeAlbumCard
                key={album.id}
                album={album}
                size="poster"
                details="overlay"
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white/5 p-3 text-xs text-bg-light/70">
            Aucune tendance disponible pour le moment.
          </p>
        )}
      </section>
    </div>
  );
}

function HomeAlbumCard({
  album,
  size,
  details,
}: {
  album: AlbumSummary;
  size: "wide" | "poster" | "square";
  details: "overlay" | "below";
}) {
  const sizeClass =
    size === "square" ? "aspect-square" : "h-[160px]";
  const content = (
    <div
      className={`relative w-full overflow-hidden rounded-[28px] bg-[#dfe2e7] ${sizeClass}`}
    >
      {album.coverUrl ? (
        <>
          <AlbumCoverImage src={album.coverUrl} alt="" />
          {details === "overlay" && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-2.5 pt-10">
              <p className="truncate text-[14px] leading-5 text-white">
                {album.title}
              </p>
              <p className="truncate text-[10px] leading-3 text-action-main">
                {album.artistName}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="flex h-full items-center justify-center">
          <ImagePlaceholder size={size === "wide" ? 30 : 24} />
        </div>
      )}
    </div>
  );

  if (!album.coverUrl) {
    return <div role="img" aria-label="Aucune pochette d’album">{content}</div>;
  }

  return (
    <Link
      href={`/album/${album.id}`}
      aria-label={`${album.title} par ${album.artistName}`}
      className="block min-w-0"
    >
      {content}
      {details === "below" && (
        <div className="px-2 pt-1">
          <p className="truncate text-[13px] leading-5 text-bg-light">
            {album.title}
          </p>
          <p className="truncate text-[10px] leading-3 text-action-main">
            {album.artistName}
          </p>
        </div>
      )}
    </Link>
  );
}
