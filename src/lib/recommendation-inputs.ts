import type {
  AlbumSummary,
  ArtistSummary,
  CollectionEntry,
  Review,
  TrackedAlbumEntry,
  UserProfile,
} from "@/types/startrack";

export function getRecommendationInputs({
  profile,
  reviews,
  followedArtists,
  trackedAlbums,
  listenlist,
  collection,
}: {
  profile: UserProfile;
  reviews: Review[];
  followedArtists: ArtistSummary[];
  trackedAlbums: Record<string, TrackedAlbumEntry>;
  listenlist: AlbumSummary[];
  collection: CollectionEntry[];
}): { artistIds: string[]; excludedAlbumIds: string[] } {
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
}
