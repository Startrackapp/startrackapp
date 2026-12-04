"use client";

import { useState } from "react";
import Link from "next/link";
import { ShareModal } from "@/components/features/album/ShareModal";
import { MobileShell } from "@/components/layout/MobileShell";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";
import type { Review } from "@/types/startrack";

interface FriendActivityGroup {
  authorId?: string;
  authorHandle: string;
  authorName: string;
  authorAvatarUrl?: string;
  reviews: Review[];
}

function groupByFriend(reviews: Review[]) {
  const groups = new Map<string, FriendActivityGroup>();

  for (const review of reviews) {
    const key = review.authorId ?? review.authorHandle;
    const group = groups.get(key);
    if (group) {
      group.reviews.push(review);
    } else {
      groups.set(key, {
        authorId: review.authorId,
        authorHandle: review.authorHandle,
        authorName: review.authorName,
        authorAvatarUrl: review.authorAvatarUrl,
        reviews: [review],
      });
    }
  }

  return [...groups.values()];
}

export default function ActivitePage() {
  const { profile, friends, reviews } = useStartrack();
  const friendIds = new Set(friends.map((friend) => friend.id));
  const friendHandles = new Set(friends.map((friend) => friend.handle));
  const friendGroups = groupByFriend(
    reviews.filter(
      (review) =>
        review.authorHandle !== profile.handle &&
        (friendIds.has(review.authorId ?? "") ||
          friendHandles.has(review.authorHandle)),
    ),
  );

  return (
    <MobileShell showTopBar={false} noPadding>
      <div className="px-5 pt-7">
        <h1 className="font-display text-[36px] leading-[1.05] startrack-gradient-text">
          Activité de mes amis
        </h1>

        {friendGroups.length === 0 ? (
          <div className="mt-8 space-y-2 rounded-[24px] border border-stroke-default p-5 text-center">
            <p className="text-sm text-bg-light/80">Aucune activité récente.</p>
            <Link href="/recherche" className="text-xs text-action-main underline">
              Chercher un album à noter
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-3 pb-4">
            {friendGroups.map((group) => {
              const profileId =
                group.authorId ??
                friends.find((friend) => friend.handle === group.authorHandle)?.id;
              const authorHeading = (
                <>
                  <ActivityAuthorAvatar group={group} />
                  <h2 className="font-display text-[20px] leading-tight text-text-main">
                    {group.authorName}
                  </h2>
                </>
              );

              return (
                <section key={group.authorId ?? group.authorHandle} className="space-y-2">
                  {profileId ? (
                    <Link
                      href={`/amis/${profileId}`}
                      aria-label={`Voir le profil de ${group.authorName}`}
                      className="flex items-center gap-3 px-1"
                    >
                      {authorHeading}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 px-1">
                      {authorHeading}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {group.reviews.map((review) => (
                      <FriendActivityReview key={review.id} review={review} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </MobileShell>
  );
}

function ActivityAuthorAvatar({ group }: { group: FriendActivityGroup }) {
  return (
    <span className="h-[34px] w-[34px] shrink-0 overflow-hidden rounded-full bg-[#dfe2e7]">
      <FriendAvatar
        friend={{
          name: group.authorName,
          handle: group.authorHandle,
          avatarUrl: group.authorAvatarUrl ?? "",
        }}
        className="h-full w-full object-cover"
      />
    </span>
  );
}

function FriendActivityReview({ review }: { review: Review }) {
  const [liked, setLiked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const { album } = review;

  return (
    <div className="space-y-1.5">
      <Link
        href={`/album/${album.id}`}
        className="flex items-center gap-2.5 rounded-[30px] border border-stroke-default p-2.5"
      >
        <div className="relative h-[90px] w-[90px] shrink-0 overflow-hidden rounded-[26px] bg-[#dfe2e7]">
          {album.coverUrl ? (
            <img
              src={album.coverUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <ImagePlaceholder size={18} />
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="flex min-w-0 items-start justify-between gap-1">
            <div className="min-w-0">
              <p className="truncate text-[14px] leading-5 text-bg-light">
                {album.title}
              </p>
              <p className="truncate text-[10px] leading-3 text-action-main">
                {album.artistName}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-bg-light">
              <span className="text-[14px] leading-none text-[#f3d529]">★</span>
              {Math.round(review.rating * 2)}/10
            </span>
          </div>
          {(review.comment || review.targetTrackTitle) && (
            <p className="mt-2 line-clamp-3 text-[10px] leading-[14px] text-bg-light/75">
              {review.targetTrackTitle && (
                <span className="mr-1 inline-flex max-w-full items-center gap-1 rounded-full border border-text-main/35 bg-text-main/10 px-1.5 py-0.5 align-middle text-[9px] text-text-main">
                  <span aria-hidden="true">♫</span>
                  <span className="truncate">{review.targetTrackTitle}</span>
                </span>
              )}
              {review.comment}
            </p>
          )}
        </div>
      </Link>

      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          aria-label={liked ? "Ne plus aimer cette activité" : "Aimer cette activité"}
          aria-pressed={liked}
          onClick={() => setLiked((current) => !current)}
          className="glass-circle flex h-10 w-10 items-center justify-center rounded-full"
        >
          <svg
            aria-hidden="true"
            width="20"
            height="18"
            viewBox="0 0 20 18"
            fill={liked ? "#ff7bb3" : "none"}
            stroke={liked ? "#ff7bb3" : "#fff7de"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2.318 8.682C0.561 6.925 0.561 4.075 2.318 2.318 4.075 0.561 6.925 0.561 8.682 2.318L10 3.636l1.318-1.318c1.757-1.757 4.607-1.757 6.364 0s1.757 4.607 0 6.364L10 16.364 2.318 8.682Z" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={`Partager ${album.title}`}
          onClick={() => setShareOpen(true)}
          className="glass-circle flex h-10 w-10 items-center justify-center rounded-full"
        >
          <img src="/icons/partage.svg" alt="" width="20" height="22" />
        </button>
      </div>

      <ShareModal
        album={album}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
