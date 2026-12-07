"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";
import type { AlbumDetail } from "@/types/startrack";

export function ChatThreadView({ friendId }: { friendId: string }) {
  const {
    friends,
    conversations,
    trackedAlbums,
    listenlist,
    toggleListenlist,
    refreshConversation,
    sendMessage,
  } = useStartrack();
  const [text, setText] = useState("");
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [playingSharedAlbumId, setPlayingSharedAlbumId] = useState<string | null>(null);
  const [loadingPreviewAlbumId, setLoadingPreviewAlbumId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [conversationError, setConversationError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const refreshingConversation = useRef(false);

  const friend = friends.find((f) => f.id === friendId) ?? friends[0];
  const activeFriendId = friend?.id;
  const msgs = conversations[friend?.id ?? friendId] ?? [];
  const albumsToShare = Object.values(trackedAlbums).map((entry) => entry.album);
  const albumsByGenre = Object.entries(
    albumsToShare.reduce<Record<string, typeof albumsToShare>>((groups, album) => {
      const genre = album.genre?.trim() || "Sans genre";
      (groups[genre] ??= []).push(album);
      return groups;
    }, {}),
  )
    .sort(([genreA], [genreB]) =>
      genreA.localeCompare(genreB, "fr", { sensitivity: "base" }),
    )
    .map(([genre, albums]) => ({
      genre,
      albums: albums.sort((a, b) =>
        a.title.localeCompare(b.title, "fr", { sensitivity: "base" }),
      ),
    }));

  useEffect(() => {
    return () => audioRef.current?.pause();
  }, [activeFriendId]);

  const handlePlaySharedAlbumPreview = async (albumId: string) => {
    setPreviewError("");
    if (playingSharedAlbumId === albumId) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlayingSharedAlbumId(null);
      return;
    }

    audioRef.current?.pause();
    audioRef.current = null;
    setPlayingSharedAlbumId(null);
    setLoadingPreviewAlbumId(albumId);
    try {
      const response = await fetch(`/api/deezer/album/${encodeURIComponent(albumId)}`);
      const album = (await response.json()) as AlbumDetail | { error?: string };
      if (!response.ok) {
        throw new Error(
          "error" in album && album.error
            ? album.error
            : "Impossible de charger cet album.",
        );
      }

      const track = "tracks" in album
        ? album.tracks.find((item) => item.previewUrl)
        : undefined;
      if (!track?.previewUrl) {
        throw new Error("Aucun extrait n’est disponible pour cet album.");
      }

      const audio = new Audio(track.previewUrl);
      audioRef.current = audio;
      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingSharedAlbumId(null);
        }
      };
      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setPlayingSharedAlbumId(null);
          setPreviewError("Impossible de lire cet extrait.");
        }
      };
      await audio.play();
      if (audioRef.current === audio) setPlayingSharedAlbumId(albumId);
    } catch (error) {
      setPreviewError(
        error instanceof Error && error.message
          ? error.message
          : "Impossible de charger l’extrait.",
      );
    } finally {
      setLoadingPreviewAlbumId(null);
    }
  };

  useEffect(() => {
    if (!activeFriendId) return;

    const refresh = () => {
      if (
        document.visibilityState !== "visible" ||
        refreshingConversation.current
      ) {
        return;
      }
      refreshingConversation.current = true;
      void refreshConversation(activeFriendId)
        .then(() => setConversationError(""))
        .catch((error: unknown) => {
          if (error instanceof Error && error.message) {
            setConversationError(error.message);
          } else if (
            error &&
            typeof error === "object" &&
            "message" in error &&
            typeof error.message === "string"
          ) {
            setConversationError(error.message);
          } else {
            setConversationError("Impossible d’actualiser la conversation.");
          }
        })
        .finally(() => {
          refreshingConversation.current = false;
        });
    };
    refresh();
    const intervalId = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [activeFriendId, refreshConversation]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !friend) return;
    sendMessage(friend.id, { text });
    setText("");
  };

  return (
    <div className="flex min-h-[calc(100dvh-100px)] flex-col px-5 pt-5">
      <div className="flex items-center gap-3 pb-4">
        <Link
          href="/messages"
          aria-label="Retour à la messagerie"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action-main"
        >
          <svg
            aria-hidden="true"
            width="12"
            height="16"
            viewBox="0 0 9 16"
            fill="none"
            className="rotate-180 text-[#222222]"
          >
            <path
              d="M1 1L8 8L1 15"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
        {friend && (
          <Link href={`/amis/${friend.id}`} className="flex min-w-0 items-center gap-2.5">
            <FriendAvatar
              friend={friend}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-action-error object-cover"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-[18px] leading-none text-text-main">
                {friend.name}
              </p>
            </div>
            <img src="/icons/arrow.svg" alt="" width="8" height="14" />
          </Link>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto py-4">
        {msgs.map((m) => {
          const sharedAlbum = m.sharedAlbum;
          const sharedAlbumInListenlist = sharedAlbum
            ? listenlist.some((item) => item.id === sharedAlbum.id)
            : false;
          return (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === "me" ? "items-end" : "items-start"}`}
          >
            {sharedAlbum ? (
              <div
                className={`flex items-center gap-2 ${
                  m.sender === "me" ? "flex-row-reverse" : ""
                }`}
              >
                <Link
                  href={`/album/${sharedAlbum.id}`}
                  className={`w-[156px] rounded-[26px] border p-2.5 ${
                    m.sender === "me"
                      ? "border-transparent bg-[#ffdbea]"
                      : "border-stroke-default bg-bg-dark"
                  }`}
                >
                  <img
                    src={sharedAlbum.coverUrl}
                    alt=""
                    className="mx-auto aspect-square w-28 rounded-[22px] object-cover"
                  />
                  <p
                    className={`mt-1 truncate px-1 text-[13px] leading-5 ${
                      m.sender === "me" ? "text-[#222222]" : "text-bg-light"
                    }`}
                  >
                    {sharedAlbum.title}
                  </p>
                  <p
                    className={`truncate px-1 text-[10px] leading-3 ${
                      m.sender === "me" ? "text-[#a63a69]" : "text-action-main"
                    }`}
                  >
                    {sharedAlbum.artistName}
                  </p>
                </Link>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    aria-label={
                      sharedAlbumInListenlist
                        ? "Retirer l’album de la Listenlist"
                        : "Ajouter l’album à la Listenlist"
                    }
                    aria-pressed={sharedAlbumInListenlist}
                    onClick={() => toggleListenlist(sharedAlbum)}
                    className={`glass-circle flex h-9 w-9 items-center justify-center rounded-full ${
                      sharedAlbumInListenlist
                        ? "!border-action-main !bg-action-main text-white"
                        : ""
                    }`}
                  >
                    {sharedAlbumInListenlist ? (
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
                        <path d="m3 8 3.2 3.2L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <img src="/icons/wishlist.svg" alt="" width="14" height="17" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={
                      playingSharedAlbumId === sharedAlbum.id
                        ? `Mettre en pause l’extrait de ${sharedAlbum.title}`
                        : `Écouter un extrait de ${sharedAlbum.title}`
                    }
                    aria-pressed={playingSharedAlbumId === sharedAlbum.id}
                    disabled={loadingPreviewAlbumId !== null}
                    onClick={() => void handlePlaySharedAlbumPreview(sharedAlbum.id)}
                    className="glass-circle flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-60"
                  >
                    {loadingPreviewAlbumId === sharedAlbum.id ? (
                      <span aria-hidden="true" className="h-3 w-3 animate-pulse rounded-full bg-text-main" />
                    ) : playingSharedAlbumId === sharedAlbum.id ? (
                      <svg aria-hidden="true" width="13" height="14" viewBox="0 0 13 14" fill="currentColor">
                        <path d="M2 1h3v12H2zm6 0h3v12H8z" />
                      </svg>
                    ) : (
                      <img src="/icons/play.svg" alt="" width="13" height="14" />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div
                className={`max-w-[78%] rounded-[24px] px-4 py-3 text-[13px] leading-[18px] ${
                  m.sender === "me"
                    ? "bg-[#ffdbea] text-[#222222]"
                    : "border border-stroke-default text-bg-light"
                }`}
              >
                {m.text}
              </div>
            )}
            {m.createdAt && (
              <time className="mt-1 px-2 text-[10px] leading-3 text-bg-light/50">
                {m.createdAt}
              </time>
            )}
          </div>
          );
        })}
      </div>
      {previewError && (
        <p role="status" className="pb-2 text-center text-xs text-action-error">
          {previewError}
        </p>
      )}
      {conversationError && (
        <p role="alert" className="pb-2 text-center text-xs text-action-error">
          {conversationError}
        </p>
      )}

      <form onSubmit={handleSend} className="relative flex items-center gap-2 pt-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ecrire un message"
          aria-label="Écrire un message"
          className="h-12 min-w-0 flex-1 rounded-full border border-text-main bg-transparent px-4 text-sm text-bg-light placeholder:text-bg-light/70 outline-none focus:ring-2 focus:ring-text-main/50"
        />
        <button
          type="submit"
          aria-label="Envoyer le message"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action-main text-bg-light"
        >
          <img src="/icons/send.svg" alt="" width="18" height="18" />
        </button>
        <button
          type="button"
          aria-label="Options de conversation"
          aria-expanded={shareMenuOpen}
          onClick={() => setShareMenuOpen((open) => !open)}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action-main"
        >
          <img src="/icons/3points.svg" alt="" width="14" height="14" />
        </button>
        {shareMenuOpen && (
          <div
            role="dialog"
            aria-label="Partager un album"
            className="absolute bottom-16 right-0 z-30 max-h-56 w-64 overflow-y-auto rounded-[22px] border border-white/15 bg-[#303030] p-3 shadow-xl"
          >
            <p className="mb-2 font-display text-sm text-text-main">
              Partager un album
            </p>
            {albumsToShare.length > 0 ? (
              <div className="space-y-2">
                {albumsByGenre.map(({ genre, albums }) => (
                  <details key={genre} className="overflow-hidden rounded-xl bg-white/5">
                    <summary className="cursor-pointer rounded-xl px-3 py-2 text-xs font-medium text-bg-light hover:bg-white/10">
                      {genre}
                    </summary>
                    <div className="space-y-1 px-1 pb-1">
                      {albums.map((album) => (
                        <button
                          key={album.id}
                          type="button"
                          onClick={() => {
                            if (friend) sendMessage(friend.id, { sharedAlbum: album });
                            setShareMenuOpen(false);
                          }}
                          className="block w-full truncate rounded-lg px-2 py-2 text-left text-xs text-bg-light/85 hover:bg-white/10"
                        >
                          {album.title} · {album.artistName}
                        </button>
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <p className="text-xs text-bg-light/65">
                Ajoute d’abord un album à ta bibliothèque.
              </p>
            )}
          </div>
        )}
      </form>
    </div>
  );
}