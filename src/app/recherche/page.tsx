"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { FriendActivityAlbumCard } from "@/components/features/activity/FriendActivityAlbumCard";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { useStartrack } from "@/lib/store";
import type { AlbumSummary, ArtistSummary } from "@/types/startrack";

type DiscoverData = {
  newReleases: AlbumSummary[];
  recommended: AlbumSummary[];
  trending: AlbumSummary[];
  topArtists: ArtistSummary[];
};

type SearchCardSize = "portrait" | "square";
type SearchCardDetails = "overlay" | "below";

function withPlaceholders(albums: AlbumSummary[], minimumCount: number) {
  const count = Math.max(albums.length, minimumCount);
  return Array.from({ length: count }, (_, index) => albums[index] ?? null);
}

function SearchSectionTitle({
  href,
  children,
}: {
  href?: string;
  children: React.ReactNode;
}) {
  const className =
    "inline-flex items-center gap-1 font-display text-[22px] leading-tight text-text-main";

  if (!href) return <h2 className={className}>{children}</h2>;

  return (
    <Link href={href} className={className}>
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

function SearchAlbumCard({
  album,
  size,
  details,
}: {
  album: AlbumSummary | null;
  size: SearchCardSize;
  details: SearchCardDetails;
}) {
  const sizeClass = size === "square" ? "aspect-square" : "h-[160px]";
  const card = (
    <div
      className={`relative w-full overflow-hidden rounded-[28px] bg-[#dfe2e7] ${sizeClass}`}
    >
      {album?.coverUrl ? (
        <img
          src={album.coverUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full items-center justify-center">
          <ImagePlaceholder size={size === "portrait" ? 26 : 20} />
        </div>
      )}
      {album?.coverUrl && details === "overlay" && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-3 pb-2.5 pt-10">
          <p className="truncate text-[14px] leading-5 text-white">{album.title}</p>
          <p className="truncate text-[10px] leading-3 text-action-main">
            {album.artistName}
          </p>
        </div>
      )}
    </div>
  );

  const albumDetails =
    details === "below" && album ? (
      <div className="px-2 pt-1">
        <p className="truncate text-[13px] leading-5 text-bg-light">{album.title}</p>
        <p className="truncate text-[10px] leading-3 text-action-main">
          {album.artistName}
        </p>
      </div>
    ) : null;

  return album?.coverUrl ? (
    <Link
      href={`/album/${album.id}`}
      aria-label={`${album.title} par ${album.artistName}`}
      className="block min-w-0"
    >
      {card}
      {albumDetails}
    </Link>
  ) : (
    <div role="img" aria-label="Aucune pochette d’album">
      {card}
      {albumDetails}
    </div>
  );
}

function SearchArtistCard({ artist }: { artist: ArtistSummary }) {
  return (
    <Link
      href={`/artiste/${artist.id}`}
      aria-label={artist.name}
      className="block min-w-0"
    >
      <div className="aspect-square w-full overflow-hidden rounded-full bg-[#dfe2e7]">
        <img
          src={artist.pictureUrl}
          alt=""
          className="h-full w-full object-cover"
        />
      </div>
      <p className="truncate px-2 pt-1 text-[13px] leading-5 text-bg-light">
        {artist.name}
      </p>
    </Link>
  );
}

export default function RecherchePage() {
  const { profile, reviews, seedFromCatalog } = useStartrack();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [artists, setArtists] = useState<ArtistSummary[]>([]);
  const [discovery, setDiscovery] = useState<DiscoverData>({
    newReleases: [],
    recommended: [],
    trending: [],
    topArtists: [],
  });
  const [discoveryError, setDiscoveryError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadDiscovery = async () => {
      try {
        const response = await fetch("/api/deezer/chart", {
          signal: controller.signal,
        });
        const data = (await response.json()) as DiscoverData & { error?: string };
        if (!response.ok || data.error) {
          throw new Error(data.error ?? "Impossible de charger les suggestions.");
        }
        const catalog: DiscoverData = {
          newReleases: data.newReleases ?? [],
          recommended: data.recommended ?? [],
          trending: data.trending ?? [],
          topArtists: data.topArtists ?? [],
        };
        setDiscovery(catalog);
        seedFromCatalog(
          [...catalog.newReleases, ...catalog.trending],
          catalog.topArtists,
        );
        setDiscoveryError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setDiscoveryError(
          error instanceof Error
            ? error.message
            : "Impossible de charger les suggestions pour le moment.",
        );
      }
    };

    void loadDiscovery();
    return () => controller.abort();
  }, [seedFromCatalog]);

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/deezer/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as {
          albums?: AlbumSummary[];
          artists?: ArtistSummary[];
          error?: string;
        };
        if (!response.ok || data.error) {
          throw new Error(data.error ?? "La recherche est indisponible pour le moment.");
        }
        setAlbums(data.albums ?? []);
        setArtists(data.artists ?? []);
        setSearchError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setAlbums([]);
        setArtists([]);
        setSearchError(
          error instanceof Error
            ? error.message
            : "Une erreur est survenue pendant la recherche.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const friendReviews = reviews
    .filter((review) => review.authorHandle !== profile.handle)
    .slice(0, 3);
  const recommended =
    discovery.recommended.length > 0
      ? discovery.recommended.slice(0, 3)
      : discovery.trending.slice(0, 3);

  return (
    <MobileShell title="Rechercher" showBell={false}>
      <div className="space-y-4">
        <div className="relative">
          <svg
            aria-hidden="true"
            className="absolute left-4 top-1/2 -translate-y-1/2 text-text-main"
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          >
            <circle cx="8.5" cy="8.5" r="6" />
            <path d="m13 13 5 5" />
          </svg>
          <input
            type="search"
            aria-label="Rechercher un album ou un artiste"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLoading(Boolean(event.target.value.trim()));
              setAlbums([]);
              setArtists([]);
              setSearchError("");
            }}
            placeholder="Recherche un album ou un artiste"
            className="h-12 w-full rounded-full border border-stroke-default bg-[#ffdbea] pl-11 pr-4 text-sm text-[#697077] outline-none placeholder:text-[#697077] focus:ring-2 focus:ring-text-main/50"
          />
        </div>

        {!query.trim() ? (
          <div className="space-y-4">
            {discoveryError && (
              <p role="alert" className="text-xs text-action-error">
                {discoveryError}
              </p>
            )}

            <section className="space-y-2">
              <SearchSectionTitle href="/nouveautes">Nouveautés</SearchSectionTitle>
              <div className="grid grid-cols-3 gap-[5px]">
                {withPlaceholders(discovery.newReleases.slice(0, 6), 6).map(
                  (album, index) => (
                    <SearchAlbumCard
                      key={album?.id ?? `release-placeholder-${index}`}
                      album={album}
                      size="portrait"
                      details="overlay"
                    />
                  ),
                )}
              </div>
            </section>

            <section className="space-y-2">
              <SearchSectionTitle>Recommandé pour moi</SearchSectionTitle>
              <div className="grid grid-cols-3 gap-[5px]">
                {withPlaceholders(recommended, 3).map((album, index) => (
                  <SearchAlbumCard
                    key={album?.id ?? `recommended-placeholder-${index}`}
                    album={album}
                    size="square"
                    details="below"
                  />
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <SearchSectionTitle href="/activite">Albums de mes amis</SearchSectionTitle>
              <div className="grid grid-cols-3 gap-[5px]">
                {Array.from(
                  { length: Math.max(friendReviews.length, 3) },
                  (_, index) => friendReviews[index] ?? null,
                ).map((review, index) => (
                  <FriendActivityAlbumCard
                    key={review?.id ?? `friend-album-placeholder-${index}`}
                    review={review}
                  />
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {loading && (
              <p role="status" className="text-xs text-bg-light/60">
                Recherche en cours...
              </p>
            )}
            {searchError && (
              <p role="alert" className="text-xs text-action-error">
                {searchError}
              </p>
            )}

            <section className="space-y-2">
              {artists.length === 0 && albums.length === 0 && !loading && !searchError ? (
                <p className="text-xs text-bg-light/60">
                  Aucun résultat trouvé pour « {query} ».
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-[5px]">
                  {artists.map((artist) => (
                    <SearchArtistCard key={artist.id} artist={artist} />
                  ))}
                  {albums.map((album) => (
                    <SearchAlbumCard
                      key={album.id}
                      album={album}
                      size="square"
                      details="below"
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </MobileShell>
  );
}
