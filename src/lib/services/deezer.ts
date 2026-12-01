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

interface DeezerEditorialChartRaw {
  tracks?: { data?: DeezerChartTrackRaw[] };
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

async function getRecentDeezerReleases(): Promise<AlbumSummary[]> {
  const charts = await Promise.all(
    NEW_RELEASE_GENRES.map(async (genre) => ({
      genre,
      chart: await fetchDeezer<DeezerEditorialChartRaw>(
        `/editorial/${genre.id}/charts?limit=30`,
      ),
    })),
  );
  const artistSources = new Map<
    number,
    { artist: DeezerArtistRaw; genres: string[] }
  >();

  for (const { genre, chart } of charts) {
    const artists = new Map<number, DeezerArtistRaw>();
    for (const track of chart.tracks?.data ?? []) {
      if (!track.artist || artists.has(track.artist.id)) continue;
      artists.set(track.artist.id, track.artist);
      if (artists.size === 4) break;
    }

    for (const artist of artists.values()) {
      const source = artistSources.get(artist.id);
      if (source) {
        if (!source.genres.includes(genre.name)) source.genres.push(genre.name);
      } else {
        artistSources.set(artist.id, { artist, genres: [genre.name] });
      }
    }
  }

  const today = new Date();
  const releaseWindowStart = new Date(today);
  releaseWindowStart.setUTCDate(releaseWindowStart.getUTCDate() - 180);
  const earliestReleaseDate = releaseWindowStart.toISOString().slice(0, 10);
  const latestReleaseDate = today.toISOString().slice(0, 10);
  const artistAlbums = await Promise.all(
    Array.from(artistSources.values()).map(async (source) => ({
      source,
      albums: await fetchDeezer<{ data?: DeezerAlbumRaw[] }>(
        `/artist/${source.artist.id}/albums?limit=50`,
      ),
    })),
  );

  const candidates = artistAlbums.flatMap(({ source, albums }) =>
    (albums.data ?? [])
      .filter(
        (album) =>
          album.release_date &&
          album.release_date >= earliestReleaseDate &&
          album.release_date <= latestReleaseDate,
      )
      .map((raw) => {
        const album = mapAlbum(raw, source.artist);
        const genre = album.genre ?? source.genres[0];
        return { ...album, genre };
      }),
  );
  const releaseCounts = new Map<string, number>();
  const seenAlbumIds = new Set<string>();

  return candidates
    .sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""))
    .filter((album) => {
      if (seenAlbumIds.has(album.id)) return false;
      seenAlbumIds.add(album.id);
      const genre = album.genre ?? "Autres";
      const count = releaseCounts.get(genre) ?? 0;
      if (count >= 6) return false;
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
  const [chartRes, newReleases] = await Promise.all([
    fetchDeezer<{
      albums?: { data?: DeezerAlbumRaw[] };
      artists?: { data?: DeezerArtistRaw[] };
      tracks?: { data?: DeezerChartTrackRaw[] };
    }>("/chart/0?limit=24"),
    getRecentDeezerReleases(),
  ]);

  const chartAlbums = (chartRes.albums?.data ?? []).map((a) => mapAlbum(a));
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
  const topArtists = (chartRes.artists?.data ?? []).map(mapArtist);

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
  const albums = (albumsRes.data ?? []).map((a) => mapAlbum(a, artistRaw));

  return {
    ...artist,
    albums,
  };
}