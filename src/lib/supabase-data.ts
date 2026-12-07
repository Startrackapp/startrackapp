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
const CORE_PROFILE_COLUMNS =
  "id,username,handle,bio,avatar_url,banner_url,primary_color,text_color,top_artists,top_albums";

function isMissingColumnError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as {
    code?: string;
    message?: string;
    details?: string;
  };
  const text =
    `${candidate.code ?? ""} ${candidate.message ?? ""} ${candidate.details ?? ""}`
      .toLowerCase();
  return (
    candidate.code === "42703" ||
    candidate.code === "PGRST204" ||
    text.includes("does not exist") ||
    (text.includes("column") &&
      (text.includes("could not find") || text.includes("not found")))
  );
}

async function selectProfiles(
  supabase: SupabaseClient,
  ids: string[],
): Promise<ProfileRow[]> {
  const result = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .in("id", ids);

  if (result.error && isMissingColumnError(result.error)) {
    const fallback = await supabase
      .from("profiles")
      .select(CORE_PROFILE_COLUMNS)
      .in("id", ids);
    if (fallback.error) throw fallback.error;
    return await mergePublicAppState(supabase, (fallback.data ?? []) as ProfileRow[]);
  }

  if (result.error) throw result.error;
  return await mergePublicAppState(supabase, (result.data ?? []) as ProfileRow[]);
}

async function mergePublicAppState(
  supabase: SupabaseClient,
  profiles: ProfileRow[],
): Promise<ProfileRow[]> {
  if (profiles.length === 0) return profiles;

  const ids = profiles.map((profile) => profile.id);
  const { data, error } = await supabase
    .from("user_app_state")
    .select("user_id,state")
    .in("user_id", ids);

  if (error) return profiles;

  const statesByUserId = new Map(
    ((data ?? []) as { user_id: string; state: Record<string, unknown> }[])
      .map((row) => [row.user_id, row.state]),
  );

  return profiles.map((profile) => {
    const state = statesByUserId.get(profile.id);
    if (!state) return profile;
    return {
      ...profile,
      collection:
        profile.collection?.length
          ? profile.collection
          : (state.collection as CollectionEntry[] | undefined) ?? [],
      lists:
        profile.lists?.length
          ? profile.lists
          : (state.lists as CustomList[] | undefined) ?? [],
    };
  });
}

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
  const result = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", friendId)
    .maybeSingle();

  if (result.error && isMissingColumnError(result.error)) {
    const fallback = await supabase
      .from("profiles")
      .select(CORE_PROFILE_COLUMNS)
      .eq("id", friendId)
      .maybeSingle();
    if (fallback.error) throw fallback.error;
    const [friendProfile] = await mergePublicAppState(
      supabase,
      fallback.data ? [fallback.data as ProfileRow] : [],
    );
    return friendProfile ? mapFriend(friendProfile) : null;
  }

  if (result.error) throw result.error;
  const [friendProfile] = await mergePublicAppState(
    supabase,
    result.data ? [result.data as ProfileRow] : [],
  );
  return friendProfile ? mapFriend(friendProfile) : null;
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
    const relatedProfiles = await selectProfiles(supabase, relatedIds);
    for (const profile of relatedProfiles) {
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
  const result = await supabase
    .from("messages")
    .select("id,sender_id,recipient_id,text,shared_album,created_at,read_at")
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(500);

  let rows = (result.data ?? []) as MessageRow[];
  if (result.error && isMissingColumnError(result.error)) {
    const fallback = await supabase
      .from("messages")
      .select("id,sender_id,recipient_id,text,shared_album,created_at")
      .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(500);
    if (fallback.error) throw fallback.error;
    rows = (fallback.data ?? []) as MessageRow[];
  } else if (result.error) {
    throw result.error;
  }

  const conversations: Record<string, ChatMessage[]> = {};
  for (const row of rows.reverse()) {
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

  if (error && isMissingColumnError(error)) return;
  if (error) throw error;
}

export async function loadConversation(
  supabase: SupabaseClient,
  userId: string,
  friendId: string,
): Promise<ChatMessage[]> {
  const result = await supabase
    .from("messages")
    .select("id,sender_id,recipient_id,text,shared_album,created_at,read_at")
    .or(
      `and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`,
    )
    .order("created_at", { ascending: false })
    .limit(500);

  let rows = (result.data ?? []) as MessageRow[];
  if (result.error && isMissingColumnError(result.error)) {
    const fallback = await supabase
      .from("messages")
      .select("id,sender_id,recipient_id,text,shared_album,created_at")
      .or(
        `and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`,
      )
      .order("created_at", { ascending: false })
      .limit(500);
    if (fallback.error) throw fallback.error;
    rows = (fallback.data ?? []) as MessageRow[];
  } else if (result.error) {
    throw result.error;
  }

  return rows
    .reverse()
    .map((row) => mapMessage(row, userId));
}

export async function loadUserData(
  supabase: SupabaseClient,
  userId: string,
): Promise<LoadedUserData> {
  const profileResult = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle();

  let profileRow = profileResult.data as ProfileRow | null;
  if (profileResult.error && isMissingColumnError(profileResult.error)) {
    const fallback = await supabase
      .from("profiles")
      .select(CORE_PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle();
    if (fallback.error) throw fallback.error;
    profileRow = fallback.data as ProfileRow | null;
  } else if (profileResult.error) {
    throw profileResult.error;
  }

  const [stateResult, social] = await Promise.all([
    supabase
      .from("user_app_state")
      .select("state")
      .eq("user_id", userId)
      .maybeSingle(),
    loadSocialState(supabase, userId),
  ]);

  if (stateResult.error) throw stateResult.error;

  return {
    profile: profileRow
      ? mapProfile(profileRow)
      : {
          username: "Startracker",
          handle: "",
          bio: "",
          avatarUrl: "",
          bannerUrl: "",
          primaryColor: DEFAULT_PROFILE_PRIMARY_COLOR,
          textColor: DEFAULT_PROFILE_TEXT_COLOR,
          topArtists: [],
          topAlbums: [],
        },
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

  if (error && isMissingColumnError(error)) {
    throw new Error(
      "La base de données doit être mise à jour pour partager les collections publiques (migration Supabase 20261204090000).",
    );
  }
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

  if (error && isMissingColumnError(error)) {
    throw new Error(
      "La base de données doit être mise à jour pour partager les listes publiques (migration Supabase 20261207110000).",
    );
  }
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
