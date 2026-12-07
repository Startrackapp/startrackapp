"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MobileShell } from "@/components/layout/MobileShell";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

export default function MessageriePage() {
  const { friends, conversations, refreshConversations } = useStartrack();
  const [filter, setFilter] = useState("");
  const [newConversationOpen, setNewConversationOpen] = useState(false);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void refreshConversations().catch(() => undefined);
    };
    refresh();
    const intervalId = window.setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refreshConversations]);

  const normalizedFilter = filter.trim().replace(/^@/, "").toLowerCase();
  const filtered = friends.filter((friend) =>
    `${friend.name} ${friend.handle}`
      .toLowerCase()
      .includes(normalizedFilter),
  );

  return (
    <MobileShell title="Messagerie" showBell={false}>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Rechercher un Startracker"
            placeholder="Rechercher un @identifiant"
            className="h-12 min-w-0 flex-1 rounded-full bg-[#ffdbea] px-4 text-sm text-text-form outline-none placeholder:text-text-form/80 focus:ring-2 focus:ring-text-main/50"
          />
          <Link
            href="/amis"
            aria-label="Voir mes amis"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action-main"
          >
            <img src="/icons/ajouter_ami.svg" alt="" width="20" height="20" />
          </Link>
          <button
            type="button"
            aria-label="Nouvelle conversation"
            onClick={() => setNewConversationOpen(true)}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action-main"
          >
            <img src="/icons/plus.svg" alt="" width="18" height="18" />
          </button>
        </div>

        <div>
          {filtered.map((friend) => {
            const msgs = conversations[friend.id] ?? [];
            const last = msgs[msgs.length - 1];
            const unreadCount = msgs.filter(
              (message) => message.sender === "them" && !message.isRead,
            ).length;
            const preview = last?.sharedAlbum
              ? `Album partagé : ${last.sharedAlbum.title}`
              : last?.text ?? "Démarrer la conversation";

            return (
              <Link
                key={friend.id}
                href={`/messages/${friend.id}`}
                className="flex items-center gap-3 px-1 py-3 transition-colors hover:bg-white/5"
              >
                <FriendAvatar
                  friend={friend}
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-display text-[15px] leading-5 text-text-main">
                      {friend.name}
                    </p>
                    {last && (
                      <span className="shrink-0 text-[10px] text-bg-light/55">
                        {last.createdAt}
                      </span>
                    )}
                    {unreadCount > 0 && (
                      <span
                        aria-label={`${unreadCount} message${unreadCount === 1 ? "" : "s"} non lu${unreadCount === 1 ? "" : "s"}`}
                        className="startrack-badge-pop flex h-2.5 w-2.5 shrink-0 rounded-full bg-action-main"
                      />
                    )}
                  </div>
                  <p className="mt-1 truncate text-xs leading-4 text-bg-light/85">
                    {preview}
                  </p>
                </div>
              </Link>
            );
          })}
          {filtered.length === 0 && (
            <p className="py-4 text-center text-xs text-bg-light/60">
              Aucun ami trouvé.
            </p>
          )}
        </div>
      </div>

      {newConversationOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setNewConversationOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-conversation-title"
            className="w-full max-w-[393px] rounded-t-[28px] bg-[#222222] p-5 pb-10"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="new-conversation-title"
                className="font-display text-xl text-text-main"
              >
                Nouvelle conversation
              </h2>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setNewConversationOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"
              >
                <img src="/icons/croix.svg" alt="" width="14" height="14" />
              </button>
            </div>
            <p className="mb-3 text-xs text-bg-light/65">
              Choisis un ami pour commencer à discuter.
            </p>
            <div className="max-h-[50vh] space-y-1 overflow-y-auto">
              {friends.map((friend) => (
                <Link
                  key={friend.id}
                  href={`/messages/${friend.id}`}
                  onClick={() => setNewConversationOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/5"
                >
                  <FriendAvatar
                    friend={friend}
                    className="h-9 w-9 rounded-full object-cover"
                  />
                  <span className="flex-1 text-sm text-bg-light">
                    {friend.name}
                  </span>
                  <span className="text-xs text-text-main">Écrire</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </MobileShell>
  );
}