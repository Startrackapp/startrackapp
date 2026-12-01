"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStartrack } from "@/lib/store";
import { AppLoadingScreen } from "@/components/layout/AppLoadingScreen";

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
    profile,
    onboardingCompleted,
    storeError,
    clearStoreError,
  } = useStartrack();
  const isPublicRoute = PUBLIC_PATHS.has(pathname);
  const isAuthForm = pathname === "/connexion" || pathname === "/inscription";
  const isOnboardingRoute = pathname === "/onboarding";
  const needsOnboarding =
    accountLoaded &&
    (onboardingCompleted === false ||
      (onboardingCompleted !== true && profile.username.trim() === "Startracker"));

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
    if (configured && userId && accountLoaded && isAuthForm) {
      router.replace(needsOnboarding ? "/onboarding" : "/");
      return;
    }
    if (
      configured &&
      userId &&
      accountLoaded &&
      needsOnboarding &&
      !isOnboardingRoute &&
      !isPublicRoute
    ) {
      router.replace("/onboarding");
      return;
    }
    if (
      configured &&
      userId &&
      accountLoaded &&
      isOnboardingRoute &&
      onboardingCompleted === true
    ) {
      router.replace("/");
    }
  }, [
    accountLoaded,
    configured,
    isAuthForm,
    isOnboardingRoute,
    isPublicRoute,
    needsOnboarding,
    onboardingCompleted,
    ready,
    router,
    userId,
  ]);

  if (!ready && pathname === "/auth/callback") {
    return <>{children}</>;
  }

  if (
    !ready ||
    (!isPublicRoute && (!configured || !userId || !accountLoaded)) ||
    (configured && !!userId && isAuthForm) ||
    (needsOnboarding && !isOnboardingRoute && !isPublicRoute) ||
    (isOnboardingRoute && onboardingCompleted === true)
  ) {
    if (ready && configured && userId && !accountLoaded && storeError) {
      return (
        <AppLoadingScreen message="Configuration du compte...">
          <p role="alert" className="text-sm text-action-error">{storeError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-action-main px-5 py-3 text-sm text-bg-light"
          >
            Réessayer
          </button>
        </AppLoadingScreen>
      );
    }
    return (
      <AppLoadingScreen
        message={configured && userId && !accountLoaded ? "Configuration du compte..." : undefined}
      />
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
