"use client";

import { useEffect, useState } from "react";

const BUILD_ID_STORAGE_KEY = "startrack-build-id";

export function UpdatePrompt() {
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    let active = true;

    const checkForUpdate = async () => {
      const response = await fetch("/api/app-version", { cache: "no-store" });
      if (!response.ok) {
        throw new Error("Impossible de vérifier les mises à jour.");
      }

      const data = (await response.json()) as { buildId?: string };
      if (!data.buildId) {
        throw new Error("La version de l’application est invalide.");
      }

      const previousBuildId = window.localStorage.getItem(BUILD_ID_STORAGE_KEY);
      if (previousBuildId && previousBuildId !== data.buildId && active) {
        setUpdateAvailable(true);
      }
      window.localStorage.setItem(BUILD_ID_STORAGE_KEY, data.buildId);
    };

    const safelyCheckForUpdate = () => {
      void checkForUpdate().catch((error: unknown) => {
        console.error("Impossible de vérifier les mises à jour.", error);
      });
    };

    safelyCheckForUpdate();
    const intervalId = window.setInterval(safelyCheckForUpdate, 5 * 60 * 1000);
    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") safelyCheckForUpdate();
    };
    document.addEventListener("visibilitychange", checkWhenVisible);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    };
  }, []);

  if (!updateAvailable) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-5 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-update-title"
        className="w-full max-w-[353px] space-y-4 rounded-3xl border border-white/15 bg-bg-dark p-5"
      >
        <div className="space-y-1">
          <h2
            id="app-update-title"
            className="font-display text-xl text-text-main"
          >
            Mise à jour disponible
          </h2>
          <p className="text-sm text-bg-light/75">
            Une nouvelle version de Startrack est prête. Recharge la page pour
            en profiter.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setUpdateAvailable(false)}
            className="rounded-full border border-white/20 px-4 py-2 text-sm text-bg-light/75"
          >
            Plus tard
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-text-main px-4 py-2 text-sm text-bg-dark"
          >
            Recharger
          </button>
        </div>
      </section>
    </div>
  );
}
