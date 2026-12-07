export type CollectionFormat = "vinyl" | "cd";
export type AlbumListenStatus = "started" | "completed" | "dropped";

export interface Track {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  previewUrl?: string;
}

export interface AlbumSummary {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  coverUrl: string;
  coverXlUrl?: string;
  releaseDate?: string;
  genre?: string;
}

export interface AlbumDetail extends AlbumSummary {
  nbTracks: number;
  durationSec: number;
  fans?: number;
  tracks: Track[];
}

export interface ArtistSummary {
  id: string;
  name: string;
  pictureUrl: string;
  pictureXlUrl?: string;
  nbFan?: number;
  nbAlbum?: number;
}

export interface ArtistDetail extends ArtistSummary {
  albums: AlbumSummary[];
}

export interface Review {
  id: string;
  authorId?: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  album: AlbumSummary;
  rating: number;
  comment: string;
  targetTrackTitle?: string;
  tags: string[];
  createdAt: string;
}

export interface CustomList {
  id: string;
  title: string;
  bio: string;
  albums: AlbumSummary[];
}

export interface CollectionEntry {
  album: AlbumSummary;
  format: CollectionFormat;
  addedAt: string;
}

export interface TrackedAlbumEntry {
  album: AlbumSummary;
  status: AlbumListenStatus;
  checkedTrackIds: string[];
  totalTracks: number;
  updatedAt: string;
}

export interface Friend {
  id: string;
  name: string;
  handle: string;
  bio: string;
  avatarUrl: string;
  bannerUrl?: string;
  primaryColor?: string;
  textColor?: string;
  topArtists?: ArtistSummary[];
  topAlbums?: AlbumSummary[];
  collection?: CollectionEntry[];
  lists?: CustomList[];
}

export interface FriendRequest {
  id: string;
  sender: Friend;
}

export interface ChatMessage {
  id: string;
  sender: "me" | "them";
  text?: string;
  sharedAlbum?: AlbumSummary;
  createdAt: string;
  isRead: boolean;
}

export interface Conversation {
  friendId: string;
  messages: ChatMessage[];
}

export interface UserProfile {
  username: string;
  handle: string;
  bio: string;
  avatarUrl?: string;
  bannerUrl?: string;
  primaryColor?: string;
  textColor?: string;
  topArtists?: ArtistSummary[];
  topAlbums?: AlbumSummary[];
}