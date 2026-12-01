"use client";

import Link from "next/link";
import type { AlbumSummary } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { StarIcon } from "@/components/ui/RatingStars";

interface AlbumCardProps {
  album: AlbumSummary;
  variant?: "default" | "hero" | "minimal" | "poster";
  badgeText?: string;
  badgeRating?: number;
}

export function AlbumCard({
  album,
  variant = "default",
  badgeText,
  badgeRating,
}: AlbumCardProps) {
  const { trackedAlbums } = useStartrack();
  const tracked = trackedAlbums[album.id];
  const isCompleted = tracked?.status === "completed";
  const isStarted = tracked?.status === "started";

  /* ── HERO ──────────────────────────────────────────────── */
  if (variant === "hero") {
    return (
      <Link
        href={`/album/${album.id}`}
        className="block overflow-hidden hover:scale-[1.01] transition-transform"
        style={{
          borderRadius: "28px",
          backgroundColor: "#2f2f2f",
        }}
      >
        <div
          className="relative w-full overflow-hidden"
          style={{ height: "160px" }}
        >
          <img
            src={album.coverXlUrl || album.coverUrl}
            alt={album.title}
            className="w-full h-full object-cover"
          />
          {/* Dégradé bas */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{
              height: "60%",
              background:
                "linear-gradient(to top, rgba(34,34,34,0.9) 0%, transparent 100%)",
            }}
          />
          {(badgeText || badgeRating !== undefined) && (
            <span
              className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm"
              style={{
                borderRadius: "999px",
                backgroundColor: "rgba(34,34,34,0.75)",
                color: "#fff7de",
              }}
            >
              {badgeText}
              {badgeRating !== undefined && (
                <span className="inline-flex items-center gap-0.5">
                  <StarIcon filled size={11} />
                  {badgeRating}
                </span>
              )}
            </span>
          )}
          {isCompleted && (
            <span
              className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center text-xs"
              style={{
                borderRadius: "999px",
                backgroundColor: "var(--color-action-main)",
                color: "var(--color-bg-light)",
              }}
            >
              <img src="/icons/check.svg" alt="" width="13" height="10" />
            </span>
          )}
          <div className="absolute bottom-3 left-3.5 right-3.5">
            <p
              className="text-[15px] font-semibold truncate"
              style={{ color: "#fff7de" }}
            >
              {album.title}
            </p>
            <p className="text-[12px] truncate" style={{ color: "#ff7d26" }}>
              {album.artistName}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "poster") {
    return (
      <Link
        href={`/album/${album.id}`}
        className="block overflow-hidden hover:scale-[1.01] transition-transform"
        style={{ borderRadius: "26px", backgroundColor: "#2f2f2f" }}
      >
        <div className="relative h-[160px] w-full overflow-hidden">
          <img
            src={album.coverXlUrl || album.coverUrl}
            alt={album.title}
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-3/5"
            style={{
              background:
                "linear-gradient(to top, rgba(34,34,34,0.9) 0%, transparent 100%)",
            }}
          />
          <div className="absolute bottom-2.5 left-2.5 right-2.5">
            <p className="line-clamp-2 text-[12px] font-semibold leading-tight text-text-main">
              {album.title}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-accent">
              {album.artistName}
            </p>
          </div>
        </div>
      </Link>
    );
  }

  /* ── MINIMAL ───────────────────────────────────────────── */
  if (variant === "minimal") {
    return (
      <Link href={`/album/${album.id}`} className="block group">
        <div
          className="relative aspect-square overflow-hidden"
          style={{ borderRadius: "18px", backgroundColor: "#2f2f2f" }}
        >
          <img
            src={album.coverUrl}
            alt={album.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {isCompleted && (
            <span
              className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center text-[10px]"
              style={{
                borderRadius: "999px",
                backgroundColor: "var(--color-action-main)",
                color: "var(--color-bg-light)",
              }}
            >
              <img src="/icons/check.svg" alt="" width="13" height="10" />
            </span>
          )}
          {isStarted && !isCompleted && (
            <span
              className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center text-[10px]"
              style={{
                borderRadius: "999px",
                backgroundColor: "rgba(34,34,34,0.8)",
                color: "var(--color-text-main)",
                border: "1px solid var(--color-text-main)",
              }}
            >
              •
            </span>
          )}
        </div>
        <p
          className="mt-1.5 text-[11px] text-center truncate"
          style={{
            color: "color-mix(in srgb, var(--color-bg-light) 90%, transparent)",
          }}
        >
          {album.title}
        </p>
      </Link>
    );
  }

  /* ── DEFAULT (grille 3 col) ────────────────────────────── */
  return (
    <Link
      href={`/album/${album.id}`}
      className="flex flex-col overflow-hidden hover:scale-[1.02] transition-transform"
      style={{ borderRadius: "18px", backgroundColor: "#2f2f2f" }}
    >
      <div
        className="relative aspect-square w-full overflow-hidden"
        style={{ backgroundColor: "#3a3a3a" }}
      >
        <img
          src={album.coverUrl}
          alt={album.title}
          className="w-full h-full object-cover"
        />
        {(badgeText || badgeRating !== undefined) && (
          <span
            className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-2 py-0.5 text-[10px] backdrop-blur-sm"
            style={{
              borderRadius: "999px",
              backgroundColor: "rgba(34,34,34,0.8)",
              color: "#fff7de",
            }}
          >
            {badgeText}
            {badgeRating !== undefined && (
              <span className="inline-flex items-center gap-0.5">
                <StarIcon filled size={10} />
                {badgeRating}
              </span>
            )}
          </span>
        )}
        {isCompleted && (
          <span
            className="absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center text-[10px]"
            style={{
              borderRadius: "999px",
              backgroundColor: "#ff7d26",
              color: "#fff7de",
            }}
          >
            <img src="/icons/check.svg" alt="" width="13" height="10" />
          </span>
        )}
      </div>
      <div className="px-2 py-1.5">
        <p
          className="text-[11px] leading-tight font-medium truncate"
          style={{ color: "#fff7de" }}
        >
          {album.title}
        </p>
        <p
          className="text-[10px] leading-tight truncate mt-0.5"
          style={{ color: "#ff7d26" }}
        >
          {album.artistName}
        </p>
      </div>
    </Link>
  );
}
