import type {
  AlbumDetail,
  AlbumSummary,
  ArtistDetail,
  ArtistSummary,
  Track,
} from "@/types/startrack";

const DEEZER_API = "https://api.deezer.com";

export const NEW_RELEASE_GENRES = [
  { id: 132, name: "Pop" },
  { id: 116, name: "Rap / Hip Hop" },
  { id: 152, name: "Rock" },
  { id: 113, name: "Dance" },
  { id: 165, name: "R&B" },
  { id: 106, name: "Electro" },
  { id: 85, name: "Alternative" },
] as const;

interface DeezerArtistRaw {
  id: number;
  name: string;
  picture?: string;
  picture_medium?: string;
  picture_big?: string;
  picture_xl?: string;
  nb_fan?: number;
  nb_album?: number;
}

interface DeezerAlbumRaw {
  id: number;
  title: string;
  record_type?: string;
  cover?: string;
  cover_medium?: string;
  cover_big?: string;
  cover_xl?: string;
  release_date?: string;
  nb_tracks?: number;
  duration?: number;
  fans?: number;
  genre_id?: number;
  genres?: { data?: Array<{ id: number; name: string }> };
  artist?: DeezerArtistRaw;
  tracks?: {
    data?: Array<{
      id: number;
      title: string;
      duration: number;
      track_position?: number;
      preview?: string;
    }>;
  };
}

interface DeezerChartTrackRaw {
  album?: DeezerAlbumRaw;
  artist?: DeezerArtistRaw;
}

function mapAlbum(raw: DeezerAlbumRaw, fallbackArtist?: DeezerArtistRaw): AlbumSummary {
  const artist = raw.artist ?? fallbackArtist;
  return {
    id: String(raw.id),
    title: raw.title,
    artistId: artist ? String(artist.id) : "0",
    artistName: artist?.name ?? "Artiste inconnu",
    coverUrl: raw.cover_medium || raw.cover_big || raw.cover || "",
    coverXlUrl: raw.cover_xl || raw.cover_big || raw.cover_medium || "",
    releaseDate: raw.release_date,
    genre:
      raw.genres?.data?.[0]?.name ??
      NEW_RELEASE_GENRES.find((genre) => genre.id === raw.genre_id)?.name,
  };
}

function mapArtist(raw: DeezerArtistRaw): ArtistSummary {
  return {
    id: String(raw.id),
    name: raw.name,
    pictureUrl: raw.picture_medium || raw.picture_big || raw.picture || "",
    pictureXlUrl: raw.picture_xl || raw.picture_big || raw.picture_medium || "",
    nbFan: raw.nb_fan,
    nbAlbum: raw.nb_album,
  };
}

function normalizeAlbumTitle(title: string): string {
  const normalizedTitle = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const editionSuffix =
    /\s+(?:deluxe|expanded|special|anniversary|collector s|collectors|bonus tracks?|remaster(?:ed)?|reissue(?:d)?|explicit|clean|edition deluxe|edition speciale|edition anniversaire|edition remasterisee|version deluxe|version remasterisee)(?:\s+(?:edition|version))?(?:\s+\d{4})?$/;
  let canonicalTitle = normalizedTitle;
  let previousTitle = "";

  while (canonicalTitle && canonicalTitle !== previousTitle) {
    previousTitle = canonicalTitle;
    canonicalTitle = canonicalTitle.replace(editionSuffix, "").trim();
  }

  return canonicalTitle || normalizedTitle;
}

function dedupeArtistAlbums(albums: DeezerAlbumRaw[]): DeezerAlbumRaw[] {
  const typePriority: Record<string, number> = {
    album: 3,
    ep: 2,
    single: 1,
  };
  const isPreferred = (candidate: DeezerAlbumRaw, existing: DeezerAlbumRaw) => {
    const typeDifference =
      (typePriority[candidate.record_type ?? ""] ?? 0) -
      (typePriority[existing.record_type ?? ""] ?? 0);
    if (typeDifference !== 0) return typeDifference > 0;

    const dateDifference = (candidate.release_date ?? "").localeCompare(
      existing.release_date ?? "",
    );
    if (dateDifference !== 0) return dateDifference > 0;

    return (candidate.nb_tracks ?? 0) > (existing.nb_tracks ?? 0);
  };
  const uniqueAlbums = new Map<string, DeezerAlbumRaw>();

  for (const album of albums) {
    const titleKey = normalizeAlbumTitle(album.title);
    const key = titleKey || String(album.id);
    const existing = uniqueAlbums.get(key);
    if (!existing || isPreferred(album, existing)) {
      uniqueAlbums.set(key, album);
    }
  }

  return [...uniqueAlbums.values()];
}

async function fetchDeezer<T>(path: string, revalidate = 1800): Promise<T> {
  const res = await fetch(`${DEEZER_API}${path}`, {
    next: { revalidate },
  });
  if (!res.ok) {
    throw new Error(`Deezer API error ${res.status} on ${path}`);
  }
  const data = (await res.json()) as T & { error?: { message?: string } };
  if (data && typeof data === "object" && "error" in data && data.error) {
    throw new Error(data.error.message || "Deezer API returned an error");
  }
  return data;
}

async function getRecentDeezerReleases(
  chartArtists: DeezerArtistRaw[],
  chartAlbums: DeezerAlbumRaw[],
): Promise<AlbumSummary[]> {
  const today = new Date();
  const releaseWindowStart = new Date(today);
  releaseWindowStart.setUTCDate(releaseWindowStart.getUTCDate() - 90);
  const earliestReleaseDate = releaseWindowStart.toISOString().slice(0, 10);
  const latestReleaseDate = today.toISOString().slice(0, 10);
  const artistsById = new Map<number, DeezerArtistRaw>();
  const candidateCount = Math.max(chartArtists.length, chartAlbums.length);

  for (let index = 0; index < candidateCount && artistsById.size < 48; index += 1) {
    for (const artist of [chartArtists[index], chartAlbums[index]?.artist]) {
      if (artist && !artistsById.has(artist.id)) {
        artistsById.set(artist.id, artist);
        if (artistsById.size === 48) break;
      }
    }
  }

  const artists = [...artistsById.values()];
  const popularityByArtistId = new Map(
    [...chartArtists, ...chartAlbums.map((album) => album.artist)]
      .filter((artist): artist is DeezerArtistRaw => Boolean(artist))
      .map((artist) => [artist.id, artist.nb_fan ?? 0]),
  );
  for (const artist of artists) {
    popularityByArtistId.set(
      artist.id,
      Math.max(popularityByArtistId.get(artist.id) ?? 0, artist.nb_fan ?? 0),
    );
  }
  const artistAlbums: Array<{
    artist: DeezerArtistRaw;
    albums: { data?: DeezerAlbumRaw[] };
  }> = [];
  for (let index = 0; index < artists.length; index += 8) {
    const batch = await Promise.all(
      artists.slice(index, index + 8).map(async (artist) => ({
        artist,
        albums: await fetchDeezer<{ data?: DeezerAlbumRaw[] }>(
          `/artist/${artist.id}/albums?limit=50`,
        ),
      })),
    );
    artistAlbums.push(...batch);
  }

  const isRecentAlbum = (raw: DeezerAlbumRaw) =>
    raw.record_type !== "single" &&
    raw.release_date &&
    raw.release_date >= earliestReleaseDate &&
    raw.release_date <= latestReleaseDate;
  const mappedCandidates: Array<AlbumSummary & { popularity: number }> = [
    ...artistAlbums.flatMap(({ artist, albums }) =>
      (albums.data ?? [])
        .filter(isRecentAlbum)
        .map((raw) => {
          const album = mapAlbum(raw, artist);
          return {
            ...album,
            genre: album.genre ?? "Autres",
            popularity: popularityByArtistId.get(artist.id) ?? artist.nb_fan ?? 0,
          };
        }),
    ),
    ...chartAlbums.filter(isRecentAlbum).map((raw) => {
      const album = mapAlbum(raw);
      return {
        ...album,
        genre: album.genre ?? "Autres",
        popularity: popularityByArtistId.get(Number(album.artistId)) ?? raw.artist?.nb_fan ?? 0,
      };
    }),
  ];
  const releaseCounts = new Map<string, number>();
  const seenAlbumIds = new Set<string>();
  const seenArtistIds = new Set<string>();

  return mappedCandidates
    .sort((a, b) =>
      (b.releaseDate ?? "").localeCompare(a.releaseDate ?? "") ||
      b.popularity - a.popularity,
    )
    .filter((album) => {
      if (
        seenAlbumIds.has(album.id) ||
        (album.artistId !== "0" && seenArtistIds.has(album.artistId))
      ) {
        return false;
      }

      const genre = album.genre ?? "Autres";
      const count = releaseCounts.get(genre) ?? 0;
      if (count >= 15) return false;

      seenAlbumIds.add(album.id);
      if (album.artistId !== "0") seenArtistIds.add(album.artistId);
      releaseCounts.set(genre, count + 1);
      return true;
    });
}

export async function getHomeCatalog(): Promise<{
  newReleases: AlbumSummary[];
  recommended: AlbumSummary[];
  trending: AlbumSummary[];
  topArtists: ArtistSummary[];
}> {
  const chartRes = await fetchDeezer<{
    albums?: { data?: DeezerAlbumRaw[] };
    artists?: { data?: DeezerArtistRaw[] };
    tracks?: { data?: DeezerChartTrackRaw[] };
  }>("/chart/0?limit=100");
  const chartAlbumData = chartRes.albums?.data ?? [];
  const newReleases = await getRecentDeezerReleases(
    chartRes.artists?.data ?? [],
    chartAlbumData,
  );

  const chartAlbums = chartAlbumData.map((a) => mapAlbum(a));
  const trending: AlbumSummary[] = [];
  const seenTrendingAlbumIds = new Set<string>();
  for (const track of chartRes.tracks?.data ?? []) {
    if (!track.album) continue;
    const album = mapAlbum(track.album, track.artist);
    if (seenTrendingAlbumIds.has(album.id)) continue;
    seenTrendingAlbumIds.add(album.id);
    trending.push(album);
    if (trending.length === 12) break;
  }
  const recommended =
    chartAlbums.length > 6
      ? chartAlbums.slice(6, 15)
      : [...newReleases].reverse().slice(0, 6);
  const topArtists = (chartRes.artists?.data ?? [])
    .slice(0, 24)
    .map(mapArtist);

  return { newReleases, recommended, trending, topArtists };
}

export async function searchDeezerCatalog(query: string): Promise<{
  albums: AlbumSummary[];
  artists: ArtistSummary[];
}> {
  const q = query.trim();
  if (!q) return { albums: [], artists: [] };

  const encoded = encodeURIComponent(q);
  const [albumsRes, artistsRes] = await Promise.all([
    fetchDeezer<{ data?: DeezerAlbumRaw[] }>(`/search/album?q=${encoded}&limit=18`, 300),
    fetchDeezer<{ data?: DeezerArtistRaw[] }>(`/search/artist?q=${encoded}&limit=8`, 300),
  ]);

  return {
    albums: (albumsRes.data ?? []).map((a) => mapAlbum(a)),
    artists: (artistsRes.data ?? []).map(mapArtist),
  };
}

export async function getPersonalizedRecommendations(
  artistIds: string[],
  excludedAlbumIds: string[],
): Promise<AlbumSummary[]> {
  const seedArtistIds = Array.from(
    new Set(artistIds.filter((id) => /^\d{1,15}$/.test(id) && Number(id) > 0)),
  ).slice(0, 6);
  if (seedArtistIds.length === 0) return [];

  const excludedIds = new Set(
    excludedAlbumIds.filter((id) => /^\d{1,15}$/.test(id)).slice(0, 250),
  );
  const relatedResponses = await Promise.all(
    seedArtistIds.map((id) =>
      fetchDeezer<{ data?: DeezerArtistRaw[] }>(
        `/artist/${id}/related?limit=4`,
      ),
    ),
  );

  const relatedArtists: DeezerArtistRaw[] = [];
  const seenArtistIds = new Set(seedArtistIds);
  for (const artist of relatedResponses.flatMap((response) => response.data ?? [])) {
    const id = String(artist.id);
    if (seenArtistIds.has(id)) continue;
    seenArtistIds.add(id);
    relatedArtists.push(artist);
    if (relatedArtists.length === 8) break;
  }
  if (relatedArtists.length === 0) return [];

  const albumLists = await Promise.all(
    relatedArtists.map(async (artist) => {
      const response = await fetchDeezer<{ data?: DeezerAlbumRaw[] }>(
        `/artist/${artist.id}/albums?limit=10`,
      );
      return (response.data ?? []).map((album) => mapAlbum(album, artist));
    }),
  );

  const recommendations: AlbumSummary[] = [];
  const seenAlbumIds = new Set(excludedIds);
  for (let albumIndex = 0; albumIndex < 10 && recommendations.length < 12; albumIndex += 1) {
    for (const albums of albumLists) {
      const album = albums[albumIndex];
      if (!album || seenAlbumIds.has(album.id)) continue;
      seenAlbumIds.add(album.id);
      recommendations.push(album);
      if (recommendations.length === 12) break;
    }
  }

  return recommendations;
}

export async function getPersonalizedNewReleases(
  artistIds: string[],
): Promise<AlbumSummary[]> {
  const seedArtistIds = Array.from(
    new Set(artistIds.filter((id) => /^\d{1,15}$/.test(id) && Number(id) > 0)),
  ).slice(0, 6);
  if (seedArtistIds.length === 0) return [];

  const today = new Date();
  const releaseWindowStart = new Date(today);
  releaseWindowStart.setUTCDate(releaseWindowStart.getUTCDate() - 90);
  const earliestReleaseDate = releaseWindowStart.toISOString().slice(0, 10);
  const latestReleaseDate = today.toISOString().slice(0, 10);

  const artistResponses = await Promise.all(
    seedArtistIds.map(async (id) => {
      const [artist, albums] = await Promise.all([
        fetchDeezer<DeezerArtistRaw>(`/artist/${encodeURIComponent(id)}`),
        fetchDeezer<{ data?: DeezerAlbumRaw[] }>(
          `/artist/${encodeURIComponent(id)}/albums?limit=50`,
        ),
      ]);
      return (albums.data ?? [])
        .filter(
          (album) =>
            album.record_type !== "single" &&
            album.release_date &&
            album.release_date >= earliestReleaseDate &&
            album.release_date <= latestReleaseDate,
        )
        .map((album) => mapAlbum(album, artist));
    }),
  );

  const releases: AlbumSummary[] = [];
  const seenAlbumIds = new Set<string>();
  for (const artistAlbums of artistResponses) {
    for (const album of artistAlbums) {
      if (seenAlbumIds.has(album.id)) continue;
      seenAlbumIds.add(album.id);
      releases.push(album);
    }
  }

  return releases.sort((a, b) =>
    (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""),
  );
}

export async function getDeezerAlbum(id: string): Promise<AlbumDetail> {
  const raw = await fetchDeezer<DeezerAlbumRaw>(`/album/${encodeURIComponent(id)}`);
  const base = mapAlbum(raw);
  const tracks: Track[] = (raw.tracks?.data ?? []).map((t, index) => ({
    id: String(t.id),
    number: t.track_position ?? index + 1,
    title: t.title,
    durationSec: t.duration,
    previewUrl: t.preview || undefined,
  }));

  return {
    ...base,
    nbTracks: raw.nb_tracks ?? tracks.length,
    durationSec: raw.duration ?? tracks.reduce((acc, t) => acc + t.durationSec, 0),
    fans: raw.fans,
    tracks,
  };
}

export async function getDeezerArtist(id: string): Promise<ArtistDetail> {
  const [artistRaw, albumsRes] = await Promise.all([
    fetchDeezer<DeezerArtistRaw>(`/artist/${encodeURIComponent(id)}`),
    fetchDeezer<{ data?: DeezerAlbumRaw[] }>(
      `/artist/${encodeURIComponent(id)}/albums?limit=24`
    ),
  ]);

  const artist = mapArtist(artistRaw);
  const albums = dedupeArtistAlbums(albumsRes.data ?? []).map((a) =>
    mapAlbum(a, artistRaw),
  );

  return {
    ...artist,
    albums,
  };
}