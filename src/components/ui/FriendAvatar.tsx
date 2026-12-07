"use client";

import { useEffect, useState } from "react";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import type { Friend } from "@/types/startrack";

export function FriendAvatar({
  friend,
  className = "",
}: {
  friend: Pick<Friend, "name" | "handle" | "avatarUrl">;
  className?: string;
}) {
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  useEffect(() => {
    setFailedAvatarUrl(null);
  }, [friend.avatarUrl]);
  const hasCustomAvatar =
    friend.avatarUrl &&
    !friend.avatarUrl.includes("api.dicebear.com") &&
    failedAvatarUrl !== friend.avatarUrl;

  if (hasCustomAvatar) {
    return (
      <img
        src={friend.avatarUrl}
        alt={friend.name}
        className={className}
        onError={() => setFailedAvatarUrl(friend.avatarUrl)}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={friend.name}
      className={`inline-flex shrink-0 overflow-hidden rounded-full bg-black ${className}`}
    >
      <DefaultAvatar
        handle={friend.handle}
        className="h-full w-full object-cover"
      />
    </span>
  );
}
