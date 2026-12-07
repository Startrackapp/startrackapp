import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_PROFILE_PRIMARY_COLOR,
  DEFAULT_PROFILE_TEXT_COLOR,
} from "@/lib/profile-theme";
import type {
  AlbumSummary,
  ArtistSummary,
  ChatMessage,
  CollectionEntry,
  CustomList,
  Friend,
  FriendRequest,
  Review,
  TrackedAlbumEntry,
  UserProfile,
} from "@/types/startrack";

export interface PersistedAppState {
  theme: "dark" | "light";
  trackedAlbums: Record<string, TrackedAlbumEntry>;
  listenlist: AlbumSummary[];
  followedArtists: ArtistSummary[];
  collection: CollectionEntry[];
  lists: CustomList[];
  hydratedFromCatalog: boolean;
  onboardingCompleted?: boolean;
}

export interface SocialState {
  reviews: Review[];
  friends: Friend[];
  friendRequests: FriendRequest[];
  sentFriendRequests: Friend[];
  conversations: Record<string, ChatMessage[]>;
}

export interface LoadedUserData {
  profile: UserProfile;
  appState: Partial<PersistedAppState>;
  social: SocialState;
}

interface ProfileRow {
  id: string;
  username: string;
  handle: string;
  bio: string;
  avatar_url: string;
  banner_url: string;
  primary_color: string;
  text_color: string;
  top_artists: ArtistSummary[];
  top_albums: AlbumSummary[];
  collection: CollectionEntry[];
  lists?: CustomList[];
}

interface FriendshipRow {
  id: string;
  requester_id: string;
  addressee_id: string;
  accepted_at: string | null;
}

interface ReviewRow {
  id: string;
  author_id: string;
  album: AlbumSummary;
  rating: number;
  comment: string;
  target_track_title: string | null;
  tags: string[];
  created_at: string;
  profiles: ProfileRow | ProfileRow[] | null;
}

interface MessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string | null;
  shared_album: AlbumSummary | null;
  created_at: string;
  read_at: string | null;
}

const PROFILE_COLUMNS =
  "id,username,handle,bio,avatar_url,banner_url,primary_color,text_color,top_artists,top_albums,collection,lists";

function mapProfile(row: ProfileRow): UserProfile {
  return {
    username: row.username,
    handle: row.handle,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    bannerUrl: row.banner_url,
    primaryColor: row.primary_color || DEFAULT_PROFILE_PRIMARY_COLOR,
    textColor: row.text_color || DEFAULT_PROFILE_TEXT_COLOR,
    topArtists: row.top_artists ?? [],
    topAlbums: row.top_albums ?? [],
  };
}

function mapFriend(row: ProfileRow): Friend {
  return {
    id: row.id,
    name: row.username,
    handle: row.handle,
    bio: row.bio,
    avatarUrl: row.avatar_url,
    bannerUrl: row.banner_url,
    primaryColor: row.primary_color,
    textColor: row.text_color,
    topArtists: row.top_artists ?? [],
    topAlbums: row.top_albums ?? [],
    collection: row.collection ?? [],
    lists: row.lists ?? [],
  };
}

function mapReview(row: ReviewRow): Review {
  const author = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  return {
    id: row.id,
    authorId: row.author_id,
    authorName: author?.username ?? "Startracker",
    authorHandle: author?.handle ?? "",
    authorAvatarUrl: author?.avatar_url ?? "",
    album: row.album,
    rating: Number(row.rating),
    comment: row.comment,
    targetTrackTitle: row.target_track_title ?? undefined,
    tags: row.tags ?? [],
    createdAt: new Date(row.created_at).toLocaleDateString("fr-FR"),
  };
}

export async function loadFriendProfile(
  supabase: SupabaseClient,
  friendId: string,
): Promise<Friend | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", friendId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapFriend(data as ProfileRow) : null;
}

function mapMessage(row: MessageRow, userId: string): ChatMessage {
  const createdAt = new Date(row.created_at);
  return {
    id: row.id,
    sender: row.sender_id === userId ? "me" : "them",
    text: row.text ?? undefined,
    sharedAlbum: row.shared_album ?? undefined,
    isRead: Boolean(row.read_at),
    createdAt: Number.isNaN(createdAt.getTime())
      ? ""
      : createdAt.toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
  };
}

export async function loadSocialState(
  supabase: SupabaseClient,
  userId: string,
): Promise<SocialState> {
  const [friendshipResult, reviewResult, conversations] = await Promise.all([
    supabase
      .from("friendships")
      .select("id,requester_id,addressee_id,accepted_at")
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
    supabase
      .from("reviews")
      .select(
        "id,author_id,album,rating,comment,target_track_title,tags,created_at,profiles(id,username,handle,bio,avatar_url,banner_url,primary_color,text_color,top_artists,top_albums)",
      )
      .order("created_at", { ascending: false })
      .limit(250),
    loadRecentConversations(supabase, userId),
  ]);

  if (friendshipResult.error) throw friendshipResult.error;
  if (reviewResult.error) throw reviewResult.error;

  const friendships = (friendshipResult.data ?? []) as FriendshipRow[];
  const profilesById = new Map<string, ProfileRow>();
  const relatedIds = [
    ...new Set(
      friendships
        .flatMap((row) => [row.requester_id, row.addressee_id])
        .filter((id) => id !== userId),
    ),
  ];

  if (relatedIds.length > 0) {
    const profileResult = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .in("id", relatedIds);
    if (profileResult.error) throw profileResult.error;
    for (const profile of (profileResult.data ?? []) as ProfileRow[]) {
      profilesById.set(profile.id, profile);
    }
  }

  const friends: Friend[] = [];
  const friendRequests: FriendRequest[] = [];
  const sentFriendRequests: Friend[] = [];

  for (const row of friendships) {
    const otherId = row.requester_id === userId ? row.addressee_id : row.requester_id;
    const profile = profilesById.get(otherId);
    if (!profile) continue;

    if (row.accepted_at) {
      friends.push(mapFriend(profile));
    } else if (row.addressee_id === userId) {
      friendRequests.push({ id: row.id, sender: mapFriend(profile) });
    } else {
      sentFriendRequests.push(mapFriend(profile));
    }
  }

  return {
    reviews: ((reviewResult.data ?? []) as ReviewRow[]).map(mapReview),
    friends,
    friendRequests,
    sentFriendRequests,
    conversations,
  };
}

export async function loadRecentConversations(
  supabase: SupabaseClient,
  userId: string,
): Promise<Record<string, ChatMessage[]>> {
  const { data, error } = await supabase
    .from("messages")
    .select("id,sender_id,recipient_id,text,shared_album,created_at,read_at")
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;

  const conversations: Record<string, ChatMessage[]> = {};
  for (const row of ((data ?? []) as MessageRow[]).reverse()) {
    const friendId = row.sender_id === userId ? row.recipient_id : row.sender_id;
    conversations[friendId] ??= [];
    conversations[friendId].push(mapMessage(row, userId));
  }
  return conversations;
}

export async function markConversationRead(
  supabase: SupabaseClient,
  userId: string,
  friendId: string,
) {
  const { error } = await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("sender_id", friendId)
    .eq("recipient_id", userId)
    .is("read_at", null);

  if (error) throw error;
}

export async function loadConversation(
  supabase: SupabaseClient,
  userId: string,
  friendId: string,
): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("id,sender_id,recipient_id,text,shared_album,created_at,read_at")
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`,
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw error;
  return ((data ?? []) as MessageRow[])
    .reverse()
    .map((row) => mapMessage(row, userId));
}

export async function loadUserData(
  supabase: SupabaseClient,
  userId: string,
): Promise<LoadedUserData> {
  const [profileResult, stateResult, social] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .single(),
    supabase
      .from("user_app_state")
      .select("state")
      .eq("user_id", userId)
      .maybeSingle(),
    loadSocialState(supabase, userId),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (stateResult.error) throw stateResult.error;

  return {
    profile: mapProfile(profileResult.data as ProfileRow),
    appState: (stateResult.data?.state ?? {}) as Partial<PersistedAppState>,
    social,
  };
}

export async function saveProfile(
  supabase: SupabaseClient,
  userId: string,
  profile: UserProfile,
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      username: profile.username,
      handle: profile.handle,
      bio: profile.bio,
      avatar_url: profile.avatarUrl ?? "",
      banner_url: profile.bannerUrl ?? "",
      primary_color: profile.primaryColor ?? DEFAULT_PROFILE_PRIMARY_COLOR,
      text_color: profile.textColor ?? DEFAULT_PROFILE_TEXT_COLOR,
      top_artists: profile.topArtists ?? [],
      top_albums: profile.topAlbums ?? [],
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

export async function savePublicCollection(
  supabase: SupabaseClient,
  userId: string,
  collection: CollectionEntry[],
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      collection,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

export async function savePublicLists(
  supabase: SupabaseClient,
  userId: string,
  lists: CustomList[],
) {
  const { error } = await supabase
    .from("profiles")
    .update({
      lists,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

  if (error) throw error;
}

export async function saveAppState(
  supabase: SupabaseClient,
  userId: string,
  state: PersistedAppState,
) {
  const { error } = await supabase
    .from("user_app_state")
    .upsert(
      { user_id: userId, state, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );

  if (error) throw error;
}
