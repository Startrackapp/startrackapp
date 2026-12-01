"use client";

import { useEffect } from "react";
import Link from "next/link";
import type { AlbumSummary, ArtistSummary } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { FriendActivityAlbumCard } from "@/components/features/activity/FriendActivityAlbumCard";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

interface HomeFeedProps {
  newReleases: AlbumSummary[];
  recommended: AlbumSummary[];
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
  recommended,
  trending,
  topArtists,
}: HomeFeedProps) {
  const { profile, reviews, seedFromCatalog } = useStartrack();

  useEffect(() => {
    seedFromCatalog([...newReleases, ...trending], topArtists);
  }, [newReleases, trending, topArtists, seedFromCatalog]);

  const heroAlbum = newReleases[0];
  const subNewReleases = newReleases.slice(1, 4);
  const friendReviews = reviews
    .filter((review) => review.authorHandle !== profile.handle)
    .slice(0, 3);

  return (
    <div className="space-y-5">
      <section className="space-y-2.5">
        <SectionTitle href="/nouveautes">Nouveautés</SectionTitle>
        <HomeAlbumCard album={heroAlbum ?? null} size="wide" details="overlay" />
        <div className="grid grid-cols-3 gap-[5px]">
          {withPlaceholders(subNewReleases, 3).map((album, index) => (
            <HomeAlbumCard
              key={album?.id ?? `new-placeholder-${index}`}
              album={album}
              size="poster"
              details="overlay"
            />
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        <SectionTitle>Recommandé pour moi</SectionTitle>
        <div className="grid grid-cols-3 gap-[5px]">
          {withPlaceholders(recommended.slice(0, 3), 3).map((album, index) => (
            <HomeAlbumCard
              key={album?.id ?? `recommended-placeholder-${index}`}
              album={album}
              size="square"
              details="below"
            />
          ))}
        </div>
      </section>

      <section className="space-y-1.5">
        <SectionTitle href="/activite">Activité de mes amis</SectionTitle>
        <div className="grid grid-cols-3 gap-[5px]">
          {Array.from(
            { length: Math.max(friendReviews.length, 3) },
            (_, index) => friendReviews[index] ?? null,
          ).map((review, index) => (
            <FriendActivityAlbumCard
              key={review?.id ?? `friend-placeholder-${index}`}
              review={review}
            />
          ))}
        </div>
      </section>

      <section className="space-y-2.5 pb-4">
        <SectionTitle>Tendances du moment</SectionTitle>
        <div className="grid grid-cols-3 gap-[5px]">
          {withPlaceholders(trending.slice(0, 6), 6).map((album, index) => (
            <HomeAlbumCard
              key={album?.id ?? `trending-placeholder-${index}`}
              album={album}
              size="poster"
              details="overlay"
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function withPlaceholders(albums: AlbumSummary[], minimumCount: number) {
  const count = Math.max(albums.length, minimumCount);
  return Array.from({ length: count }, (_, index) => albums[index] ?? null);
}

function HomeAlbumCard({
  album,
  size,
  details,
}: {
  album: AlbumSummary | null;
  size: "wide" | "poster" | "square";
  details: "overlay" | "below";
}) {
  const sizeClass =
    size === "square" ? "aspect-square" : "h-[160px]";
  const content = (
    <div
      className={`relative w-full overflow-hidden rounded-[28px] bg-[#dfe2e7] ${sizeClass}`}
    >
      {album?.coverUrl ? (
        <>
          <img
            src={album.coverUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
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

  if (!album?.coverUrl) {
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
