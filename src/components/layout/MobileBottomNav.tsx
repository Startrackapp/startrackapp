"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";
import { useStartrack } from "@/lib/store";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { profile } = useStartrack();

  const isHome =
    pathname === "/" ||
    pathname.startsWith("/nouveautes") ||
    pathname.startsWith("/activite");
  const isSearch = pathname.startsWith("/recherche");
  const isLibrary =
    pathname.startsWith("/bibliotheque") ||
    pathname.startsWith("/artiste") ||
    pathname.startsWith("/listes");
  const isMessages = pathname.startsWith("/messages");
  const isProfile =
    pathname.startsWith("/profil") || pathname.startsWith("/amis");
  const hasCustomAvatar =
    profile.avatarUrl && !profile.avatarUrl.includes("seed=Luuwzz");

  return (
    <nav
      aria-label="Navigation principale"
      className="glass-pill-nav fixed bottom-5 left-1/2 -translate-x-1/2 z-40 rounded-full flex items-center justify-around"
      style={{
        width: "calc(100% - 2.5rem)",
        maxWidth: "343px",
        height: "64px",
        padding: "0 12px",
      }}
    >
      {/* Accueil */}
      <Link
        href="/"
        aria-label="Accueil"
        aria-current={isHome ? "page" : undefined}
        className="rounded-full p-[9px] transition-opacity"
        style={{
          opacity: isHome ? 1 : 0.6,
        }}
      >
        <img src="/icons/home.svg" alt="" width="20" height="20" />
      </Link>

      {/* Recherche */}
      <Link
        href="/recherche"
        aria-label="Recherche"
        aria-current={isSearch ? "page" : undefined}
        className="rounded-full p-[9px] transition-opacity"
        style={{
          opacity: isSearch ? 1 : 0.6,
        }}
      >
        <img src="/icons/recherche.svg" alt="" width="20" height="20" />
      </Link>

      {/* Bibliothèque */}
      <Link
        href="/bibliotheque"
        aria-label="Bibliothèque"
        aria-current={isLibrary ? "page" : undefined}
        className="rounded-full p-[9px] transition-opacity"
        style={{
          opacity: isLibrary ? 1 : 0.6,
        }}
      >
        <img src="/icons/collection.svg" alt="" width="20" height="20" />
      </Link>

      {/* Messages */}
      <Link
        href="/messages"
        aria-label="Messagerie"
        aria-current={isMessages ? "page" : undefined}
        className="rounded-full p-[9px] transition-opacity"
        style={{
          opacity: isMessages ? 1 : 0.6,
        }}
      >
        <img src="/icons/message.svg" alt="" width="20" height="20" />
      </Link>

      {/* Profil */}
      <Link
        href="/profil"
        aria-label="Profil"
        aria-current={isProfile ? "page" : undefined}
        className="rounded-full p-2 transition-transform hover:scale-105"
      >
        <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border border-white/40 bg-[#dfe2e7]">
          {hasCustomAvatar ? (
            <img
              src={profile.avatarUrl}
              alt={profile.username}
              className="w-full h-full object-cover"
            />
          ) : (
            <DefaultAvatar handle={profile.handle} className="h-full w-full object-cover" />
          )}
        </div>
      </Link>
    </nav>
  );
}
