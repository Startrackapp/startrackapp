"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStartrack } from "@/lib/store";

const PUBLIC_PATHS = new Set([
  "/connexion",
  "/inscription",
  "/auth/callback",
  "/reinitialiser-mot-de-passe",
]);

export function AuthGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    ready,
    configured,
    accountLoaded,
    userId,
    storeError,
    clearStoreError,
  } = useStartrack();
  const isPublicRoute = PUBLIC_PATHS.has(pathname);
  const isAuthForm = pathname === "/connexion" || pathname === "/inscription";

  useEffect(() => {
    if (!ready) return;
    if (!configured && !isPublicRoute) {
      router.replace("/connexion");
      return;
    }
    if (configured && !userId && !isPublicRoute) {
      router.replace("/connexion");
      return;
    }
    if (configured && userId && isAuthForm) router.replace("/");
  }, [configured, isAuthForm, isPublicRoute, ready, router, userId]);

  if (
    !ready ||
    (!isPublicRoute && (!configured || !userId || !accountLoaded))
  ) {
    if (ready && configured && userId && !accountLoaded && storeError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg-dark px-5 text-center">
          <p role="alert" className="text-sm text-action-error">{storeError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-action-main px-5 py-3 text-sm text-bg-light"
          >
            Réessayer
          </button>
        </div>
      );
    }
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-dark px-5 text-center text-sm text-bg-light/70">
        <p>Chargement de ton compte Startrack…</p>
      </div>
    );
  }

  return (
    <>
      {children}
      {storeError && (
        <div
          role="alert"
          className="fixed bottom-[92px] left-1/2 z-[100] flex w-[calc(100%-32px)] max-w-[360px] -translate-x-1/2 items-start gap-3 rounded-[22px] border border-action-error/35 bg-bg-dark/95 p-3 text-xs text-bg-light shadow-xl"
        >
          <span className="min-w-0 flex-1">{storeError}</span>
          <button
            type="button"
            aria-label="Fermer le message"
            onClick={clearStoreError}
            className="shrink-0 text-lg leading-4 text-action-error"
          >
            ×
          </button>
        </div>
      )}
    </>
  );
}
