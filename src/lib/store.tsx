"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from "react";
import type {
  AlbumListenStatus,
  AlbumSummary,
  ArtistSummary,
  ChatMessage,
  CollectionEntry,
  CollectionFormat,
  CustomList,
  Friend,
  FriendRequest,
  Review,
  TrackedAlbumEntry,
  UserProfile,
} from "@/types/startrack";
import {
  DEFAULT_PROFILE_PRIMARY_COLOR,
  DEFAULT_PROFILE_TEXT_COLOR,
} from "@/lib/profile-theme";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import {
  loadConversation,
  loadFriendProfile,
  markConversationRead,
  loadRecentConversations,
  loadSocialState,
  loadUserData,
  saveAppState,
  savePublicCollection,
  savePublicLists,
  saveProfile,
  type PersistedAppState,
} from "@/lib/supabase-data";

interface StartrackState {
  profile: UserProfile;
  theme: "dark" | "light";
  trackedAlbums: Record<string, TrackedAlbumEntry>;
  listenlist: AlbumSummary[];
  followedArtists: ArtistSummary[];
  reviews: Review[];
  collection: CollectionEntry[];
  lists: CustomList[];
  friends: Friend[];
  friendRequests: FriendRequest[];
  sentFriendRequests: Friend[];
  conversations: Record<string, ChatMessage[]>;
  hydratedFromCatalog: boolean;
  onboardingCompleted?: boolean;
}

const EMPTY_STATE: StartrackState = {
  theme: "dark",
  profile: {
    username: "",
    handle: "",
    bio: "",
    avatarUrl: "",
    bannerUrl: "",
    primaryColor: DEFAULT_PROFILE_PRIMARY_COLOR,
    textColor: DEFAULT_PROFILE_TEXT_COLOR,
  },
  trackedAlbums: {},
  listenlist: [],
  followedArtists: [],
  reviews: [],
  collection: [],
  lists: [],
  friends: [],
  friendRequests: [],
  sentFriendRequests: [],
  conversations: {},
  hydratedFromCatalog: false,
};

function getStoreError(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === "object") {
    const candidate = error as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
    };
    if (typeof candidate.message === "string" && candidate.message) {
      return [candidate.message, candidate.details, candidate.hint]
        .filter((part): part is string => typeof part === "string" && !!part)
        .join(" ");
    }
  }
  return fallback;
}

function applyLocalReadState(
  conversations: Record<string, ChatMessage[]>,
  readMessageIds: Set<string>,
) {
  return Object.fromEntries(
    Object.entries(conversations).map(([friendId, messages]) => [
      friendId,
      messages.map((message) =>
        readMessageIds.has(message.id) && message.sender === "them"
          ? { ...message, isRead: true }
          : message,
      ),
    ]),
  );
}

function toPersistedAppState(state: StartrackState): PersistedAppState {
  return {
    theme: state.theme,
    trackedAlbums: state.trackedAlbums,
    listenlist: state.listenlist,
    followedArtists: state.followedArtists,
    collection: state.collection,
    lists: state.lists,
    hydratedFromCatalog: state.hydratedFromCatalog,
    onboardingCompleted: state.onboardingCompleted,
  };
}

interface StartrackContextValue extends StartrackState {
  ready: boolean;
  configured: boolean;
  accountLoaded: boolean;
  userId: string | null;
  email: string;
  storeError: string;
  clearStoreError: () => void;
  signOut: () => Promise<void>;
  searchProfiles: (query: string) => Promise<Friend[]>;
  seedFromCatalog: (albums: AlbumSummary[], artists: ArtistSummary[]) => void;
  toggleAlbumChecked: (album: AlbumSummary, totalTracks: number, allTrackIds?: string[]) => void;
  toggleTrackChecked: (album: AlbumSummary, trackId: string, totalTracks: number) => void;
  setAlbumStatus: (album: AlbumSummary, status: AlbumListenStatus, totalTracks: number) => void;
  toggleListenlist: (album: AlbumSummary) => void;
  toggleFollowArtist: (artist: ArtistSummary) => void;
  addReview: (input: {
    album: AlbumSummary;
    rating: number;
    comment: string;
    targetTrackTitle?: string;
    tags: string[];
  }) => void;
  updateReview: (
    reviewId: string,
    updates: Partial<Pick<Review, "rating" | "comment" | "tags">> & {
      targetTrackTitle?: string | null;
    },
  ) => void;
  deleteReview: (reviewId: string) => void;
  toggleCollection: (album: AlbumSummary, format: CollectionFormat) => void;
  createList: (title: string, bio: string) => CustomList;
  updateList: (id: string, title: string, bio: string) => void;
  deleteList: (id: string) => void;
  toggleAlbumInList: (listId: string, album: AlbumSummary) => void;
  refreshFriendProfile: (friendId: string) => Promise<void>;
  refreshConversations: () => Promise<void>;
  refreshConversation: (friendId: string) => Promise<void>;
  sendMessage: (
    friendId: string,
    payload: { text?: string; sharedAlbum?: AlbumSummary }
  ) => void;
  sendFriendRequest: (friend: Friend) => void;
  acceptFriendRequest: (requestId: string) => void;
  declineFriendRequest: (requestId: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  setOnboardingCompleted: (completed: boolean) => Promise<void>;
  setTheme: (theme: "dark" | "light") => void;
  deleteAccount: () => Promise<void>;
}

const StartrackContext = createContext<StartrackContextValue | null>(null);

export function StartrackProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabaseClient();
  const hasSupabaseConfig = isSupabaseConfigured();
  const [state, setState] = useState<StartrackState>(EMPTY_STATE);
  const [ready, setReady] = useState(!hasSupabaseConfig);
  const [configured] = useState(hasSupabaseConfig);
  const [accountLoaded, setAccountLoaded] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [storeError, setStoreError] = useState("");
  const hydrationId = useRef(0);
  const loadedUserId = useRef<string | null>(null);
  const locallyReadMessageIds = useRef(new Set<string>());

  const hydrateAccount = useCallback(async (nextUserId: string, nextEmail: string) => {
    if (!supabase) return;
    setEmail(nextEmail);
    if (loadedUserId.current === nextUserId) return;

    const requestId = ++hydrationId.current;
    locallyReadMessageIds.current.clear();
    setReady(false);
    setAccountLoaded(false);
    setState(EMPTY_STATE);
    loadedUserId.current = null;
    setUserId(nextUserId);
    setStoreError("");
    try {
      const loaded = await loadUserData(supabase, nextUserId);
      if (requestId !== hydrationId.current) return;
      const theme = loaded.appState.theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = theme;
      setState({
        ...EMPTY_STATE,
        ...loaded.appState,
        ...loaded.social,
        profile: loaded.profile,
        theme,
      });
      loadedUserId.current = nextUserId;
      setAccountLoaded(true);
    } catch (error) {
      if (requestId === hydrationId.current) {
        setStoreError(
          getStoreError(error, "Impossible de charger les données du compte."),
        );
      }
    } finally {
      if (requestId === hydrationId.current) setReady(true);
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;
    const handleSession = (session: {
      user: { id: string; email?: string };
    } | null) => {
      if (session) {
        void hydrateAccount(session.user.id, session.user.email ?? "");
        return;
      }

      hydrationId.current += 1;
      loadedUserId.current = null;
      setAccountLoaded(false);
      setUserId(null);
      setEmail("");
      locallyReadMessageIds.current.clear();
      setState(EMPTY_STATE);
      setStoreError("");
      setReady(true);
    };

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        window.setTimeout(() => handleSession(session), 0);
      },
    );
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setStoreError(error.message);
        setReady(true);
        return;
      }
      handleSession(data.session);
    });

    return () => {
      hydrationId.current += 1;
      authListener.subscription.unsubscribe();
    };
  }, [hydrateAccount, supabase]);

  useEffect(() => {
    if (!ready || !userId || loadedUserId.current !== userId || !supabase) return;
    const appState: PersistedAppState = {
      theme: state.theme,
      trackedAlbums: state.trackedAlbums,
      listenlist: state.listenlist,
      followedArtists: state.followedArtists,
      collection: state.collection,
      lists: state.lists,
      hydratedFromCatalog: state.hydratedFromCatalog,
      onboardingCompleted: state.onboardingCompleted,
    };
    const timer = window.setTimeout(() => {
      void saveAppState(supabase, userId, appState).catch((error: unknown) => {
        setStoreError(
          error instanceof Error
            ? error.message
            : "Impossible d’enregistrer les données du compte.",
        );
      });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    ready,
    userId,
    state.theme,
    state.trackedAlbums,
    state.listenlist,
    state.followedArtists,
    state.collection,
    state.lists,
    state.hydratedFromCatalog,
    state.onboardingCompleted,
    supabase,
  ]);

  useEffect(() => {
    if (!ready || !userId || loadedUserId.current !== userId || !supabase) return;
    const timer = window.setTimeout(() => {
      void savePublicCollection(supabase, userId, state.collection).catch(
        (error: unknown) => {
          setStoreError(
            getStoreError(
              error,
              "Impossible de partager la collection du profil.",
            ),
          );
        },
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [ready, userId, state.collection, supabase]);

  useEffect(() => {
    if (!ready || !userId || loadedUserId.current !== userId || !supabase) return;
    const timer = window.setTimeout(() => {
      void savePublicLists(supabase, userId, state.lists).catch(
        (error: unknown) => {
          setStoreError(
            getStoreError(error, "Impossible de partager les listes du profil."),
          );
        },
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [ready, userId, state.lists, supabase]);

  useEffect(() => {
    if (ready) document.documentElement.dataset.theme = state.theme;
  }, [ready, state.theme]);

  useEffect(() => {
    if (!userId || !accountLoaded || !supabase) return;

    const refreshSocial = () => {
      void loadSocialState(supabase, userId)
        .then((social) => {
          setState((current) => ({
            ...current,
            ...social,
            conversations: applyLocalReadState(
              social.conversations,
              locallyReadMessageIds.current,
            ),
          }));
        })
        .catch((error: unknown) => {
          setStoreError(
            error instanceof Error
              ? error.message
              : "Impossible de synchroniser l’activité sociale.",
          );
        });
    };
    const channel = supabase
      .channel(`startrack-social-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, refreshSocial)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, refreshSocial)
      .on("postgres_changes", { event: "*", schema: "public", table: "reviews" }, refreshSocial)
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, refreshSocial)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [accountLoaded, userId, supabase]);

  const signOut = useCallback(async () => {
    if (!supabase) throw new Error("Supabase n’est pas configuré.");
    const { error } = await supabase.auth.signOut();
    if (error) {
      setStoreError(error.message);
      throw error;
    }
  }, [supabase]);

  const searchProfiles = useCallback(
    async (query: string) => {
      if (!supabase || !userId) {
        throw new Error("Connecte-toi pour rechercher des profils.");
      }
      const term = query.trim().replace(/^@/, "").replace(/[^a-zA-Z0-9._-]/g, "");
      if (term.length < 2) return [];

      const { data, error } = await supabase
        .from("profiles")
        .select("id,username,handle,bio,avatar_url,banner_url,primary_color,text_color")
        .neq("id", userId)
        .ilike("handle", `%${term}%`)
        .limit(12);
      if (error) {
        setStoreError(error.message);
        throw error;
      }

      return (data ?? []).map((profile) => ({
        id: profile.id,
        name: profile.username,
        handle: profile.handle,
        bio: profile.bio,
        avatarUrl: profile.avatar_url,
      }));
    },
    [supabase, userId],
  );

  const seedFromCatalog = useCallback(
    (albums: AlbumSummary[], artists: ArtistSummary[]) => {
      if (albums.length === 0) return;
      void artists;
      setState((prev) =>
        prev.hydratedFromCatalog
          ? prev
          : { ...prev, hydratedFromCatalog: true },
      );
    },
    []
  );

  const toggleAlbumChecked = useCallback(
    (album: AlbumSummary, totalTracks: number, allTrackIds: string[] = []) => {
      setState((prev) => {
        const existing = prev.trackedAlbums[album.id];
        const nextTracked = { ...prev.trackedAlbums };
        if (existing?.status === "completed") {
          delete nextTracked[album.id];
        } else {
          nextTracked[album.id] = {
            album,
            status: "completed",
            checkedTrackIds: allTrackIds,
            totalTracks: Math.max(1, totalTracks),
            updatedAt: new Date().toISOString(),
          };
        }
        return { ...prev, trackedAlbums: nextTracked };
      });
    },
    []
  );

  const toggleTrackChecked = useCallback(
    (album: AlbumSummary, trackId: string, totalTracks: number) => {
      setState((prev) => {
        const existing = prev.trackedAlbums[album.id];
        const currentIds = new Set(existing?.checkedTrackIds ?? []);
        if (currentIds.has(trackId)) {
          currentIds.delete(trackId);
        } else {
          currentIds.add(trackId);
        }
        const ids = [...currentIds];
        const nextTracked = { ...prev.trackedAlbums };
        if (ids.length === 0) {
          delete nextTracked[album.id];
        } else {
          const status: AlbumListenStatus =
            totalTracks > 0 && ids.length >= totalTracks ? "completed" : "started";
          nextTracked[album.id] = {
            album,
            status,
            checkedTrackIds: ids,
            totalTracks: Math.max(1, totalTracks),
            updatedAt: new Date().toISOString(),
          };
        }
        return { ...prev, trackedAlbums: nextTracked };
      });
    },
    []
  );

  const setAlbumStatus = useCallback(
    (album: AlbumSummary, status: AlbumListenStatus, totalTracks: number) => {
      setState((prev) => ({
        ...prev,
        trackedAlbums: {
          ...prev.trackedAlbums,
          [album.id]: {
            album,
            status,
            checkedTrackIds: prev.trackedAlbums[album.id]?.checkedTrackIds ?? [],
            totalTracks: Math.max(1, totalTracks),
            updatedAt: new Date().toISOString(),
          },
        },
      }));
    },
    []
  );

  const toggleListenlist = useCallback((album: AlbumSummary) => {
    setState((prev) => {
      const exists = prev.listenlist.some((a) => a.id === album.id);
      return {
        ...prev,
        listenlist: exists
          ? prev.listenlist.filter((a) => a.id !== album.id)
          : [album, ...prev.listenlist],
      };
    });
  }, []);

  const toggleFollowArtist = useCallback((artist: ArtistSummary) => {
    setState((prev) => {
      const exists = prev.followedArtists.some((a) => a.id === artist.id);
      return {
        ...prev,
        followedArtists: exists
          ? prev.followedArtists.filter((a) => a.id !== artist.id)
          : [artist, ...prev.followedArtists],
      };
    });
  }, []);

  const addReview = useCallback(
    (input: {
      album: AlbumSummary;
      rating: number;
      comment: string;
      targetTrackTitle?: string;
      tags: string[];
    }) => {
      if (!supabase || !userId) {
        setStoreError("Connecte-toi pour publier un avis.");
        return;
      }

      void Promise.resolve(
        supabase
          .from("reviews")
          .insert({
            author_id: userId,
            album: input.album,
            rating: input.rating,
            comment: input.comment.trim(),
            target_track_title: input.targetTrackTitle ?? null,
            tags: input.tags,
          })
          .select("id,created_at")
          .single(),
      )
        .then(({ data, error }) => {
          if (error) throw error;
          const review: Review = {
            id: data.id,
            authorId: userId,
            authorName: state.profile.username,
            authorHandle: state.profile.handle,
            authorAvatarUrl: state.profile.avatarUrl ?? "",
            album: input.album,
            rating: input.rating,
            comment: input.comment.trim(),
            targetTrackTitle: input.targetTrackTitle,
            tags: input.tags,
            createdAt: new Date(data.created_at).toLocaleDateString("fr-FR"),
          };
          setState((prev) => ({
            ...prev,
            reviews: [review, ...prev.reviews.filter((item) => item.id !== review.id)],
          }));
        })
        .catch((error: unknown) => {
          setStoreError(
            error instanceof Error ? error.message : "Impossible de publier l’avis.",
          );
        });
    },
    [supabase, userId, state.profile],
  );

  const updateReview = useCallback(
    (
      reviewId: string,
      updates: Partial<Pick<Review, "rating" | "comment" | "tags">> & {
        targetTrackTitle?: string | null;
      },
    ) => {
      if (!supabase || !userId) {
        setStoreError("Connecte-toi pour modifier un avis.");
        return;
      }

      const databaseUpdates: Record<string, unknown> = {};
      if (updates.rating !== undefined) databaseUpdates.rating = updates.rating;
      if (updates.comment !== undefined) databaseUpdates.comment = updates.comment.trim();
      const hasTargetTrackUpdate = Object.prototype.hasOwnProperty.call(
        updates,
        "targetTrackTitle",
      );
      if (hasTargetTrackUpdate) {
        databaseUpdates.target_track_title = updates.targetTrackTitle ?? null;
      }
      if (updates.tags !== undefined) databaseUpdates.tags = updates.tags;
      const { targetTrackTitle, ...reviewUpdates } = updates;

      void Promise.resolve(
        supabase
          .from("reviews")
          .update(databaseUpdates)
          .eq("id", reviewId),
      )
        .then(({ error }) => {
          if (error) throw error;
          setState((prev) => ({
            ...prev,
            reviews: prev.reviews.map((review) =>
              review.id === reviewId
                ? {
                    ...review,
                    ...reviewUpdates,
                    ...(hasTargetTrackUpdate
                      ? { targetTrackTitle: targetTrackTitle ?? undefined }
                      : {}),
                    comment:
                      updates.comment === undefined
                        ? review.comment
                        : updates.comment.trim(),
                  }
                : review,
            ),
          }));
        })
        .catch((error: unknown) => {
          setStoreError(
            error instanceof Error ? error.message : "Impossible de modifier l’avis.",
          );
        });
    },
    [supabase, userId],
  );

  const deleteReview = useCallback(
    (reviewId: string) => {
      if (!supabase || !userId) {
        setStoreError("Connecte-toi pour supprimer un avis.");
        return;
      }

      void Promise.resolve(
        supabase
          .from("reviews")
          .delete()
          .eq("id", reviewId),
      )
        .then(({ error }) => {
          if (error) throw error;
          setState((prev) => ({
            ...prev,
            reviews: prev.reviews.filter((review) => review.id !== reviewId),
          }));
        })
        .catch((error: unknown) => {
          setStoreError(
            error instanceof Error ? error.message : "Impossible de supprimer l’avis.",
          );
        });
    },
    [supabase, userId],
  );

  const toggleCollection = useCallback(
    (album: AlbumSummary, format: CollectionFormat) => {
      setState((prev) => {
        const exists = prev.collection.some(
          (c) => c.album.id === album.id && c.format === format
        );
        return {
          ...prev,
          collection: exists
            ? prev.collection.filter(
                (c) => !(c.album.id === album.id && c.format === format)
              )
            : [{ album, format, addedAt: new Date().toISOString() }, ...prev.collection],
        };
      });
    },
    []
  );

  const createList = useCallback((title: string, bio: string) => {
    const created: CustomList = {
      id: `list-${Date.now()}`,
      title: title.trim() || "Nouvelle liste",
      bio: bio.trim(),
      albums: [],
    };
    setState((prev) => ({ ...prev, lists: [created, ...prev.lists] }));
    return created;
  }, []);

  const updateList = useCallback((id: string, title: string, bio: string) => {
    setState((prev) => ({
      ...prev,
      lists: prev.lists.map((l) =>
        l.id === id ? { ...l, title: title.trim() || l.title, bio: bio.trim() } : l
      ),
    }));
  }, []);

  const deleteList = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      lists: prev.lists.filter((list) => list.id !== id),
    }));
  }, []);

  const toggleAlbumInList = useCallback((listId: string, album: AlbumSummary) => {
    setState((prev) => ({
      ...prev,
      lists: prev.lists.map((l) => {
        if (l.id !== listId) return l;
        const exists = l.albums.some((a) => a.id === album.id);
        return {
          ...l,
          albums: exists
            ? l.albums.filter((a) => a.id !== album.id)
            : [album, ...l.albums],
        };
      }),
    }));
  }, []);

  const refreshConversation = useCallback(
    async (friendId: string) => {
      if (!supabase || !userId) {
        throw new Error("Connecte-toi pour actualiser la conversation.");
      }

      const messages = await loadConversation(supabase, userId, friendId);
      for (const message of messages) {
        if (message.sender === "them") {
          locallyReadMessageIds.current.add(message.id);
        }
      }
      const readMessages = applyLocalReadState(
        { [friendId]: messages },
        locallyReadMessageIds.current,
      )[friendId];

      setState((prev) => ({
        ...prev,
        conversations: {
          ...prev.conversations,
          [friendId]: readMessages,
        },
      }));
      await markConversationRead(supabase, userId, friendId);
    },
    [supabase, userId],
  );

  const refreshConversations = useCallback(async () => {
    if (!supabase || !userId) {
      throw new Error("Connecte-toi pour actualiser les conversations.");
    }

    try {
      const conversations = applyLocalReadState(
        await loadRecentConversations(supabase, userId),
        locallyReadMessageIds.current,
      );
      setState((prev) => {
        const unchanged = Object.entries(conversations).every(
          ([friendId, messages]) => {
            const currentMessages = prev.conversations[friendId] ?? [];
            return (
              currentMessages.length === messages.length &&
              currentMessages.every(
                (message, index) =>
                  message.id === messages[index]?.id &&
                  message.isRead === messages[index]?.isRead,
              )
            );
          },
        );
        if (unchanged) return prev;
        return {
          ...prev,
          conversations: { ...prev.conversations, ...conversations },
        };
      });
    } catch (error) {
      setStoreError(getStoreError(error, "Impossible d’actualiser les conversations."));
      throw error;
    }
  }, [supabase, userId]);

  const refreshFriendProfile = useCallback(
    async (friendId: string) => {
      if (!supabase || !userId) {
        throw new Error("Connecte-toi pour actualiser ce profil.");
      }

      try {
        const friend = await loadFriendProfile(supabase, friendId);
        if (!friend) return;

        setState((prev) => ({
          ...prev,
          friends: prev.friends.map((item) =>
            item.id === friendId ? friend : item,
          ),
          friendRequests: prev.friendRequests.map((request) =>
            request.sender.id === friendId
              ? { ...request, sender: friend }
              : request,
          ),
          sentFriendRequests: prev.sentFriendRequests.map((item) =>
            item.id === friendId ? friend : item,
          ),
        }));
      } catch (error) {
        setStoreError(
          error instanceof Error
            ? error.message
            : "Impossible d’actualiser le profil de cet ami.",
        );
        throw error;
      }
    },
    [supabase, userId],
  );

  const sendMessage = useCallback(
    (friendId: string, payload: { text?: string; sharedAlbum?: AlbumSummary }) => {
      if (!supabase || !userId) {
        setStoreError("Connecte-toi pour envoyer un message.");
        return;
      }

      void Promise.resolve(
        supabase
          .from("messages")
          .insert({
            sender_id: userId,
            recipient_id: friendId,
            text: payload.text?.trim() || null,
            shared_album: payload.sharedAlbum ?? null,
          })
          .select("id,sender_id,recipient_id,text,shared_album,created_at")
          .single(),
      )
        .then(({ data, error }) => {
          if (error) throw error;
          const createdAt = new Date(data.created_at);
          const message: ChatMessage = {
            id: data.id,
            sender: "me",
            text: data.text ?? undefined,
            sharedAlbum: data.shared_album ?? undefined,
            createdAt: createdAt.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            isRead: true,
          };
          setState((prev) => ({
            ...prev,
            conversations: {
              ...prev.conversations,
              [friendId]: (prev.conversations[friendId] ?? []).some(
                (item) => item.id === message.id,
              )
                ? prev.conversations[friendId]
                : [...(prev.conversations[friendId] ?? []), message],
            },
          }));
        })
        .catch((error: unknown) => {
          setStoreError(
            error instanceof Error ? error.message : "Impossible d’envoyer le message.",
          );
        });
    },
    [supabase, userId],
  );

  const sendFriendRequest = useCallback((friend: Friend) => {
    if (!supabase || !userId) {
      setStoreError("Connecte-toi pour ajouter un ami.");
      return;
    }
    if (
      state.friends.some((item) => item.id === friend.id) ||
      state.sentFriendRequests.some((item) => item.id === friend.id)
    ) {
      return;
    }

    void Promise.resolve(
      supabase
        .from("friendships")
        .insert({ requester_id: userId, addressee_id: friend.id }),
    )
      .then(({ error }) => {
        if (error) throw error;
        setState((prev) => ({
          ...prev,
          sentFriendRequests: prev.sentFriendRequests.some(
            (item) => item.id === friend.id,
          )
            ? prev.sentFriendRequests
            : [...prev.sentFriendRequests, friend],
        }));
      })
      .catch((error: unknown) => {
        setStoreError(
          error instanceof Error
            ? error.message
            : "Impossible d’envoyer la demande d’ami.",
        );
      });
  }, [supabase, userId, state.friends, state.sentFriendRequests]);

  const acceptFriendRequest = useCallback(async (requestId: string) => {
    if (!supabase || !userId) {
      setStoreError("Connecte-toi pour accepter une demande d’ami.");
      return;
    }
    try {
      const { error } = await supabase.rpc("accept_friend_request", {
        request_id: requestId,
      });
      if (error) throw error;
      if (!userId) return;
      const social = await loadSocialState(supabase, userId);
      setState((prev) => ({ ...prev, ...social }));
    } catch (loadError) {
      setStoreError(
        loadError instanceof Error
          ? loadError.message
          : "Impossible de charger la liste d’amis.",
      );
    }
  }, [supabase, userId]);

  const declineFriendRequest = useCallback(async (requestId: string) => {
    if (!supabase || !userId) {
      setStoreError("Connecte-toi pour refuser une demande d’ami.");
      return;
    }
    try {
      const { error } = await supabase
        .from("friendships")
        .delete()
        .eq("id", requestId);
      if (error) throw error;
      setState((prev) => ({
        ...prev,
        friendRequests: prev.friendRequests.filter((item) => item.id !== requestId),
      }));
    } catch (error) {
      setStoreError(
        error instanceof Error ? error.message : "Impossible de refuser la demande.",
      );
    }
  }, [supabase, userId]);

  const updateProfile = useCallback(async (patch: Partial<UserProfile>) => {
    if (!supabase || !userId) {
      throw new Error("Connecte-toi pour modifier ton profil.");
    }
    const profile = { ...state.profile, ...patch };
    try {
      await saveProfile(supabase, userId, profile);
      setState((prev) => ({ ...prev, profile }));
    } catch (error) {
      setStoreError(
        error instanceof Error ? error.message : "Impossible d’enregistrer le profil.",
      );
      throw error;
    }
  }, [supabase, userId, state.profile]);

  const setOnboardingCompleted = useCallback(async (completed: boolean) => {
    if (!supabase || !userId) {
      throw new Error("Connecte-toi pour enregistrer la configuration du compte.");
    }
    try {
      await saveAppState(
        supabase,
        userId,
        toPersistedAppState({ ...state, onboardingCompleted: completed }),
      );
      setState((prev) => ({ ...prev, onboardingCompleted: completed }));
    } catch (error) {
      setStoreError(
        error instanceof Error
          ? error.message
          : "Impossible d’enregistrer la configuration du compte.",
      );
      throw error;
    }
  }, [supabase, userId, state]);

  const setTheme = useCallback((theme: "dark" | "light") => {
    document.documentElement.dataset.theme = theme;
    setState((prev) => ({ ...prev, theme }));
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!supabase) throw new Error("Supabase n’est pas configuré.");
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    const accessToken = data.session?.access_token;
    if (!accessToken) throw new Error("Reconnecte-toi avant de supprimer ton compte.");

    const response = await fetch("/api/account", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      throw new Error(result?.error ?? "Impossible de supprimer le compte.");
    }

    await supabase.auth.signOut({ scope: "local" });
    document.documentElement.dataset.theme = EMPTY_STATE.theme;
    setState(EMPTY_STATE);
    loadedUserId.current = null;
    setAccountLoaded(false);
    setUserId(null);
    setEmail("");
  }, [supabase]);

  return (
    <StartrackContext.Provider
      value={{
        ...state,
        ready,
        configured,
        accountLoaded,
        userId,
        email,
        storeError,
        clearStoreError: () => setStoreError(""),
        signOut,
        searchProfiles,
        seedFromCatalog,
        toggleAlbumChecked,
        toggleTrackChecked,
        setAlbumStatus,
        toggleListenlist,
        toggleFollowArtist,
        addReview,
        updateReview,
        deleteReview,
        toggleCollection,
        createList,
        updateList,
        deleteList,
        toggleAlbumInList,
        refreshFriendProfile,
        refreshConversations,
        refreshConversation,
        sendMessage,
        sendFriendRequest,
        acceptFriendRequest,
        declineFriendRequest,
        updateProfile,
        setOnboardingCompleted,
        setTheme,
        deleteAccount,
      }}
    >
      {children}
    </StartrackContext.Provider>
  );
}

export function useStartrack() {
  const ctx = useContext(StartrackContext);
  if (!ctx) throw new Error("useStartrack must be used inside StartrackProvider");
  return ctx;
}