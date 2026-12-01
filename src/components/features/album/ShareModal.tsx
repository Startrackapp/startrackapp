"use client";

import { useState } from "react";
import type { AlbumSummary } from "@/types/startrack";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

interface ShareModalProps {
  album: AlbumSummary;
  open: boolean;
  onClose: () => void;
}

export function ShareModal({ album, open, onClose }: ShareModalProps) {
  const { friends, sendMessage } = useStartrack();
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (!open) return null;

  const handleSend = (friendId: string, name: string) => {
    sendMessage(friendId, { sharedAlbum: album });
    setSentTo(name);
    setTimeout(() => {
      setSentTo(null);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-[393px] rounded-t-[30px] bg-bg-dark border-t border-stroke-default/30 p-5 pb-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl text-text-main">Partager l&apos;album</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="glass-circle w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-2.5">
          <img
            src={album.coverUrl}
            alt={album.title}
            className="w-12 h-12 rounded-xl object-cover"
          />
          <div className="min-w-0">
            <p className="text-sm text-bg-light truncate">{album.title}</p>
            <p className="text-xs text-action-main truncate">{album.artistName}</p>
          </div>
        </div>

        {sentTo ? (
          <p className="text-center text-sm text-action-main py-4">
            Album envoyé à {sentTo}{" "}
            <img src="/icons/check.svg" alt="" width="14" height="10" className="inline" />
          </p>
        ) : friends.length > 0 ? (
          <div className="space-y-2">
            {friends.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleSend(f.id, f.name)}
                className="w-full flex items-center justify-between rounded-2xl px-3 py-2.5 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FriendAvatar
                    friend={f}
                    className="w-9 h-9 rounded-full object-cover"
                  />
                  <div className="text-left">
                    <p className="text-sm text-bg-light">{f.name}</p>
                    <p className="text-xs text-bg-light/50">{f.handle}</p>
                  </div>
                </div>
                <span className="text-xs px-3 py-1 rounded-full bg-action-main text-bg-light">
                  <span className="inline-flex items-center gap-1.5">
                    <img src="/icons/send.svg" alt="" width="12" height="12" />
                    Envoyer
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-bg-light/70">
            Ajoute des amis pour partager cet album avec eux.
          </p>
        )}
      </div>
    </div>
  );
}