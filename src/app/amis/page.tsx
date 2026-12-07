"use client";

import { useState } from "react";
import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";
import { AddFriendModal } from "@/components/features/profile/AddFriendModal";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

export default function AmisPage() {
  const { friends } = useStartrack();
  const [query, setQuery] = useState("");
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const normalizedHandle = query.trim().replace(/^@/, "").toLowerCase();
  const filteredFriends = friends.filter((friend) =>
    friend.handle.toLowerCase().replace(/^@/, "").includes(normalizedHandle),
  );

  return (
    <MobileShell showTopBar={false} noPadding>
      <div className="px-5 pb-6 pt-7">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-[36px] leading-none startrack-gradient-text">
            Amis
          </h1>
          <button
            type="button"
            aria-label="Ajouter un ami"
            aria-haspopup="dialog"
            aria-expanded={addFriendOpen}
            onClick={() => setAddFriendOpen(true)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action-main"
          >
            <img src="/icons/ajouter_ami.svg" alt="" width="18" height="18" />
          </button>
        </div>

        <div className="mt-3">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Rechercher un identifiant public"
            placeholder="Rechercher un @identifiant"
            className="block h-12 w-full rounded-full bg-[#ffdbea] px-4 text-sm text-text-form outline-none placeholder:text-text-form/90 focus:ring-2 focus:ring-text-main/50"
          />
        </div>

        <div className="mt-3">
          {filteredFriends.map((friend) => (
            <div key={friend.id}>
              <Link
                href={`/amis/${friend.id}`}
                className="flex items-center gap-3 py-3"
              >
                <FriendAvatar
                  friend={friend}
                  className="h-[34px] w-[34px] shrink-0 rounded-full object-cover"
                />
                <span className="font-display text-[16px] text-text-main">
                  {friend.name}
                </span>
              </Link>
            </div>
          ))}
          {filteredFriends.length === 0 && (
            <p className="py-4 text-center text-xs text-bg-light/60">
              Aucun ami trouvé.
            </p>
          )}
        </div>
      </div>
      {addFriendOpen && (
        <AddFriendModal onClose={() => setAddFriendOpen(false)} />
      )}
    </MobileShell>
  );
}