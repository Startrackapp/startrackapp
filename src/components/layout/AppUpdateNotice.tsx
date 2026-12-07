"use client";

import { useEffect, useState } from "react";

export function AppUpdateNotice() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    let checking = false;
    let currentBuildId: string | null = null;

    const checkForUpdate = async () => {
      if (checking) return;
      checking = true;
      try {
        const response = await fetch("/api/app-version", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("La vérification de mise à jour a échoué.");
        }

        const data = (await response.json()) as { buildId?: unknown };
        if (typeof data.buildId !== "string" || !data.buildId) {
          throw new Error("La réponse de version de l’application est invalide.");
        }
        if (!active) return;

        if (currentBuildId === null) {
          currentBuildId = data.buildId;
        } else if (data.buildId !== currentBuildId) {
          setUpdateAvailable(true);
        }
      } catch (error) {
        console.error("Impossible de vérifier les mises à jour.", error);
      } finally {
        checking = false;
      }
    };

    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") void checkForUpdate();
    };

    void checkForUpdate();
    const intervalId = window.setInterval(() => {
      void checkForUpdate();
    }, 60_000);
    window.addEventListener("focus", checkForUpdate);
    document.addEventListener("visibilitychange", checkWhenVisible);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", checkForUpdate);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    };
  }, []);

  if (!updateAvailable) return null;

  return (
    <aside
      role="status"
      className="fixed bottom-[92px] left-1/2 z-[110] flex w-[calc(100%-24px)] max-w-[369px] -translate-x-1/2 items-center gap-3 rounded-[22px] border border-text-main/35 bg-bg-dark/95 p-3 text-bg-light shadow-xl"
    >
      <p className="min-w-0 flex-1 text-xs">
        Une nouvelle version est disponible.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 rounded-full bg-action-main px-4 py-2 text-xs text-bg-light"
      >
        Recharger
      </button>
    </aside>
  );
}
