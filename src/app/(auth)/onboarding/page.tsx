"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { useStartrack } from "@/lib/store";

export default function OnboardingPage() {
  const router = useRouter();
  const { updateProfile, setOnboardingCompleted, userId } = useStartrack();
  const [step, setStep] = useState(1);
  const [pseudo, setPseudo] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const advance = async (skip = false) => {
    if (step === 1 && !skip && !pseudo.trim()) {
      setErrorMessage("Choisis un nom d’utilisateur pour continuer.");
      return;
    }
    setErrorMessage("");
    setSaving(true);
    try {
      if (step === 1 && !skip) {
        await setOnboardingCompleted(false);
        const slug = pseudo
          .trim()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        await updateProfile({
          username: pseudo.trim(),
          handle: `@${slug || "startracker"}-${userId?.slice(0, 6) ?? ""}`,
        });
      }
      if (step >= 4) {
        await setOnboardingCompleted(true);
        router.replace("/");
      } else {
        setStep((s) => s + 1);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Impossible d’enregistrer ton profil.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <MobileShell showTopBar={false} showNav={false} noPadding>
      <div className="px-5 pb-10 pt-7">
        <h1 className="font-display text-[36px] leading-none startrack-gradient-text">
          Bienvenue Startracker
        </h1>

        <div className="mt-[62px]">
        {errorMessage && (
          <p role="alert" className="mb-4 text-sm text-action-error">{errorMessage}</p>
        )}
        {step === 1 && (
          <div className="space-y-7">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Commence par choisir un nom !
            </h2>
            <input
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              placeholder="Nom d’utilisateur"
              aria-label="Nom d’utilisateur"
              className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90"
            />
          </div>
        )}
        {step === 2 && (
          <div className="space-y-7">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Ajoute ta playlist pour plus de recommandations !
            </h2>
            <input
              type="url"
              placeholder="Lien de ta playlist"
              aria-label="Lien de ta playlist"
              className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90"
            />
          </div>
        )}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Pour commencer ajoute 3 artistes que tu aimes !
            </h2>
            <input aria-label="Artiste 1" placeholder="Artiste" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
            <input aria-label="Artiste 2" placeholder="Artiste" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
            <input aria-label="Artiste 3" placeholder="Artiste" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
          </div>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Et ajoute 3 albums que tu adores !
            </h2>
            <input aria-label="Album 1" placeholder="Album" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
            <input aria-label="Album 2" placeholder="Album" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
            <input aria-label="Album 3" placeholder="Album" className="h-10 w-full rounded-full bg-bg-light px-3 text-sm text-text-form outline-none placeholder:text-text-form/90" />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          {step > 1 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void advance(true)}
              className="h-10 rounded-full border-2 border-action-main px-3.5 text-sm text-bg-light"
            >
              Skip
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void advance()}
            className="flex h-10 items-center gap-1 rounded-full bg-action-main px-3.5 text-sm text-bg-light disabled:opacity-60"
          >
            {saving ? "Enregistrement…" : step >= 4 ? "Terminer" : "Suivant"}
            <span aria-hidden="true" className="text-[22px] leading-none">›</span>
          </button>
        </div>
        </div>
      </div>
    </MobileShell>
  );
}