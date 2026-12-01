import type {
  AlbumDetail,
  AlbumSummary,
  ArtistDetail,
  ArtistSummary,
  Track,
} from "@/types/startrack";

const DEEZER_API = "https://api.deezer.com";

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
    genre: raw.genres?.data?.[0]?.name,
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

export async function getHomeCatalog(): Promise<{
  newReleases: AlbumSummary[];
  recommended: AlbumSummary[];
  trending: AlbumSummary[];
  topArtists: ArtistSummary[];
}> {
  const [chartRes, releasesRes] = await Promise.all([
    fetchDeezer<{
      albums?: { data?: DeezerAlbumRaw[] };
      artists?: { data?: DeezerArtistRaw[] };
    }>("/chart/0?limit=24"),
    fetchDeezer<{ data?: DeezerAlbumRaw[] }>("/editorial/0/releases?limit=18").catch(
      () => ({ data: [] as DeezerAlbumRaw[] })
    ),
  ]);

  const chartAlbums = (chartRes.albums?.data ?? []).map((a) => mapAlbum(a));
  const editorialReleases = (releasesRes.data ?? []).map((a) => mapAlbum(a));

  const newReleases =
    editorialReleases.length >= 4 ? editorialReleases : chartAlbums.slice(0, 12);
  const trending = chartAlbums.slice(0, 12);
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