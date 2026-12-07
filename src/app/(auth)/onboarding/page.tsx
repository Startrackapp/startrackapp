"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MobileShell } from "@/components/layout/MobileShell";
import { useStartrack } from "@/lib/store";
import type { ArtistSummary } from "@/types/startrack";

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, updateProfile, setOnboardingCompleted } = useStartrack();
  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState(
    profile.username.trim() === "Startracker" ? "" : profile.username,
  );
  const [handleName, setHandleName] = useState(
    profile.handle.trim() === "@Startracker" ? "" : profile.handle.replace(/^@/, ""),
  );
  const [favoriteArtists, setFavoriteArtists] = useState<
    (ArtistSummary | null)[]
  >([null, null]);
  const [errorMessage, setErrorMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedArtists = favoriteArtists.filter(
    (artist): artist is ArtistSummary => artist !== null,
  );

  const advance = async (skip = false) => {
    if (
      step === 2 &&
      !skip &&
      !/^[a-z0-9._-]{2,30}$/.test(
        handleName.trim().replace(/^@/, "").toLowerCase(),
      )
    ) {
      setErrorMessage(
        "Ton identifiant doit contenir entre 2 et 30 lettres, chiffres, points, tirets ou underscores.",
      );
      return;
    }
    setErrorMessage("");
    setSaving(true);
    try {
      if (step === 1) {
        await updateProfile({ topArtists: selectedArtists });
        setStep(2);
      } else {
        const handle = skip
          ? profile.handle.replace(/^@/, "")
          : handleName.trim().replace(/^@/, "").toLowerCase();
        await updateProfile({
          username: skip
            ? (profile.username.trim() || "Startracker")
            : displayName.trim() || handle,
          ...(!skip ? { handle: `@${handle}` } : {}),
        });
        await setOnboardingCompleted(true);
        router.replace("/");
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
          <div className="space-y-4">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Choisis jusqu’à 2 artistes que tu aimes !
            </h2>
            {favoriteArtists.map((artist, index) => (
              <ArtistAutocomplete
                key={index}
                label={`Artiste favori ${index + 1}`}
                selected={artist}
                excludedArtistIds={selectedArtists.map((item) => item.id)}
                onSelect={(nextArtist) => {
                  setFavoriteArtists((current) =>
                    current.map((item, slot) =>
                      slot === index ? nextArtist : item,
                    ),
                  );
                }}
                onRemove={() => {
                  setFavoriteArtists((current) =>
                    current.map((item, slot) => (slot === index ? null : item)),
                  );
                }}
              />
            ))}
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-[20px] leading-7 text-text-main">
              Choisis ton identifiant public
            </h2>
            <label className="block">
              <span className="mb-2 block px-4 text-xs text-bg-light/65">
                Nom affiché
              </span>
              <input
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={40}
                placeholder="Ton nom"
                aria-label="Nom affiché"
                autoComplete="name"
                className="h-12 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none placeholder:text-text-form/70"
              />
            </label>
            <label className="block">
              <span className="sr-only">Identifiant public</span>
              <span className="flex h-12 items-center rounded-full bg-bg-light px-4 text-sm text-text-form">
                <span aria-hidden="true" className="mr-1 text-text-form/60">
                  @
                </span>
                <input
                  value={handleName}
                  onChange={(event) => setHandleName(event.target.value)}
                  minLength={2}
                  maxLength={30}
                  placeholder="identifiant"
                  aria-label="Identifiant public"
                  autoComplete="username"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-text-form/70"
                />
              </span>
            </label>
            <p className="px-4 text-xs text-bg-light/65">
              C’est cet @ que tes amis utiliseront pour te trouver.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          {step === 2 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void advance(true)}
              className="h-10 rounded-full border-2 border-action-main px-3.5 text-sm text-bg-light"
            >
              Passer
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void advance()}
            className="flex h-10 items-center gap-1 rounded-full bg-action-main px-3.5 text-sm text-bg-light disabled:opacity-60"
          >
            {saving ? "Enregistrement…" : step === 2 ? "Terminer" : "Suivant"}
            <span aria-hidden="true" className="text-[22px] leading-none">›</span>
          </button>
        </div>
        </div>
      </div>
    </MobileShell>
  );
}

function ArtistAutocomplete({
  label,
  selected,
  excludedArtistIds,
  onSelect,
  onRemove,
}: {
  label: string;
  selected: ArtistSummary | null;
  excludedArtistIds: string[];
  onSelect: (artist: ArtistSummary) => void;
  onRemove: () => void;
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<ArtistSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [resultsForQuery, setResultsForQuery] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();
    if (selected || trimmedQuery.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/deezer/search?q=${encodeURIComponent(trimmedQuery)}`,
          { signal: controller.signal },
        );
        const data = (await response.json()) as {
          artists?: ArtistSummary[];
          error?: string;
        };
        if (!response.ok || data.error) {
          throw new Error(data.error ?? "La recherche d’artistes est indisponible.");
        }
        setSuggestions(data.artists ?? []);
        setSearchError("");
        setResultsForQuery(trimmedQuery);
      } catch (error) {
        if (controller.signal.aborted) return;
        setSuggestions([]);
        setSearchError(
          error instanceof Error
            ? error.message
            : "Impossible de rechercher des artistes pour le moment.",
        );
        setResultsForQuery(trimmedQuery);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, selected]);

  const visibleSuggestions = (resultsForQuery === query.trim() ? suggestions : [])
    .filter((artist) => !excludedArtistIds.includes(artist.id))
    .slice(0, 5);

  if (selected) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-action-main/50 bg-bg-light/10 p-3">
        <img
          src={selected.pictureUrl}
          alt=""
          className="h-12 w-12 rounded-full object-cover"
        />
        <span className="min-w-0 flex-1 truncate text-sm text-bg-light">
          {selected.name}
        </span>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Retirer ${selected.name}`}
          className="rounded-full px-3 py-2 text-sm text-bg-light"
        >
          Retirer
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setSuggestions([]);
          setSearchError("");
          setResultsForQuery("");
          setLoading(false);
        }}
        placeholder="Rechercher un artiste"
        aria-label={label}
        autoComplete="off"
        className="h-12 w-full rounded-full bg-bg-light px-4 text-sm text-text-form outline-none placeholder:text-text-form/90"
      />
      {loading && query.trim().length >= 2 && (
        <p role="status" className="mt-2 px-4 text-xs text-bg-light/70">
          Recherche…
        </p>
      )}
      {searchError && resultsForQuery === query.trim() && (
        <p role="alert" className="mt-2 px-4 text-xs text-action-error">
          {searchError}
        </p>
      )}
      {!loading &&
        !searchError &&
        resultsForQuery === query.trim() &&
        query.trim().length >= 2 &&
        visibleSuggestions.length === 0 && (
          <p className="mt-2 px-4 text-xs text-bg-light/70">
            Aucun artiste trouvé.
          </p>
        )}
      {visibleSuggestions.length > 0 && (
        <div
          role="listbox"
          aria-label={`Suggestions pour ${label}`}
          className="absolute inset-x-0 z-20 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-bg-light/15 bg-bg-dark p-2 shadow-xl"
        >
          {visibleSuggestions.map((artist) => (
            <button
              key={artist.id}
              type="button"
              role="option"
              aria-selected="false"
              onClick={() => {
                setQuery("");
                setSuggestions([]);
                setSearchError("");
                setResultsForQuery("");
                setLoading(false);
                onSelect(artist);
              }}
              className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm text-bg-light hover:bg-bg-light/10"
            >
              <img
                src={artist.pictureUrl}
                alt=""
                className="h-10 w-10 rounded-full object-cover"
              />
              <span className="truncate">{artist.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}