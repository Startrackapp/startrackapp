"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

export function ChatThreadView({ friendId }: { friendId: string }) {
  const {
    friends,
    conversations,
    trackedAlbums,
    toggleListenlist,
    refreshConversation,
    sendMessage,
  } = useStartrack();
  const [text, setText] = useState("");
  const [shareMenuOpen, setShareMenuOpen] = useState(false);

  const friend = friends.find((f) => f.id === friendId) ?? friends[0];
  const activeFriendId = friend?.id;
  const msgs = conversations[friend?.id ?? friendId] ?? [];
  const albumsToShare = Object.values(trackedAlbums).map((entry) => entry.album);

  useEffect(() => {
    if (!activeFriendId) return;

    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void refreshConversation(activeFriendId).catch(() => undefined);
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
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action-main"
        >
          <img src="/icons/arrow.svg" alt="" width="9" height="16" className="rotate-180" />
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
          return (
          <div
            key={m.id}
            className={`flex ${m.sender === "me" ? "justify-end" : "justify-start"}`}
          >
            {sharedAlbum ? (
              <div className="flex items-center gap-2">
                <Link
                  href={`/album/${sharedAlbum.id}`}
                  className="w-[156px] rounded-[26px] border border-stroke-default p-2.5"
                >
                  <img
                    src={sharedAlbum.coverUrl}
                    alt=""
                    className="mx-auto aspect-square w-28 rounded-[22px] object-cover"
                  />
                  <p className="mt-1 truncate px-1 text-[13px] leading-5 text-bg-light">
                    {sharedAlbum.title}
                  </p>
                  <p className="truncate px-1 text-[10px] leading-3 text-action-main">
                    {sharedAlbum.artistName}
                  </p>
                </Link>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    aria-label="Ajouter l’album à la Listenlist"
                    onClick={() => toggleListenlist(sharedAlbum)}
                    className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
                  >
                    <img src="/icons/wishlist.svg" alt="" width="14" height="17" />
                  </button>
                  <Link
                    href={`/album/${sharedAlbum.id}`}
                    aria-label={`Ouvrir ${sharedAlbum.title}`}
                    className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
                  >
                    <img src="/icons/play.svg" alt="" width="13" height="14" />
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={`max-w-[78%] rounded-[24px] px-4 py-3 text-[13px] leading-[18px] ${
                  m.sender === "me"
                    ? "bg-[#ffdbea] text-bg-dark"
                    : "border border-stroke-default text-bg-light"
                }`}
              >
                {m.text}
              </div>
            )}
          </div>
          );
        })}
      </div>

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
          <img src="/icons/3points.svg" alt="" width="18" height="18" />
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
              <div className="space-y-1">
                {albumsToShare.map((album) => (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => {
                      if (friend) sendMessage(friend.id, { sharedAlbum: album });
                      setShareMenuOpen(false);
                    }}
                    className="block w-full truncate rounded-lg px-2 py-2 text-left text-xs text-bg-light hover:bg-white/10"
                  >
                    {album.title} · {album.artistName}
                  </button>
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