"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

interface MobileTopBarProps {
  title: string;
  showBell?: boolean;
}

export function MobileTopBar({ title, showBell = true }: MobileTopBarProps) {
  const {
    friendRequests,
    acceptFriendRequest,
    declineFriendRequest,
  } = useStartrack();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notificationsOpen) return;

    const closeOnOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !notificationsRef.current?.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotificationsOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [notificationsOpen]);

  return (
    <header
      ref={notificationsRef}
      className="relative flex items-center justify-between px-5 pt-6 pb-3"
    >
      <Link
        href="/"
        className="font-display text-[32px] leading-none startrack-gradient-text"
        style={{ fontFamily: "var(--font-spicy-rice), serif" }}
      >
        {title}
      </Link>
      {showBell && (
        <div>
          <button
            type="button"
            aria-label={
              friendRequests.length
                ? `Notifications, ${friendRequests.length} demande${friendRequests.length === 1 ? "" : "s"} d’ami`
                : "Notifications"
            }
            aria-haspopup="dialog"
            aria-expanded={notificationsOpen}
            aria-controls="notifications-popover"
            onClick={() => setNotificationsOpen((open) => !open)}
            className="glass-circle relative flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105"
          >
            <img src="/icons/bell.svg" alt="" width="20" height="20" />
            {friendRequests.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-action-main px-1 text-[10px] leading-none text-white">
                {friendRequests.length}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <div
              id="notifications-popover"
              role="dialog"
              aria-label="Notifications"
              className="glass-surface notifications-glass absolute right-0 top-[calc(100%+12px)] z-50 w-[calc(100vw-2.5rem)] max-w-[340px] rounded-[24px] p-4 text-[#fff7de]"
              style={{ position: "absolute" }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg text-text-main">
                  Demandes d’amis
                </h2>
                {friendRequests.length > 0 && (
                  <span className="rounded-full bg-text-main/20 px-2 py-0.5 text-[11px] text-text-main">
                    {friendRequests.length}
                  </span>
                )}
              </div>

              {friendRequests.length === 0 ? (
                <p className="py-2 text-sm text-[#fff7de]/70">
                  Aucune nouvelle demande.
                </p>
              ) : (
                <div className="space-y-3">
                  {friendRequests.map(({ id, sender }) => (
                    <div key={id} className="flex items-center gap-2.5">
                      <FriendAvatar
                        friend={sender}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-[#fff7de]">
                          {sender.name}
                        </p>
                        <p className="truncate text-[11px] text-[#fff7de]/60">
                          {sender.handle}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => acceptFriendRequest(id)}
                          className="rounded-full bg-action-main px-2.5 py-1.5 text-[11px] text-white"
                        >
                          Accepter
                        </button>
                        <button
                          type="button"
                          onClick={() => declineFriendRequest(id)}
                          className="rounded-full border border-white/20 px-2.5 py-1.5 text-[11px] text-[#fff7de]/75"
                        >
                          Refuser
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <Link
                href="/activite"
                onClick={() => setNotificationsOpen(false)}
                className="mt-4 block border-t border-white/10 pt-3 text-center text-xs text-text-main"
              >
                Voir l’activité de mes amis
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}