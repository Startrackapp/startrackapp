"use client";

import { useEffect, useState } from "react";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import { useStartrack } from "@/lib/store";

export function AddFriendModal({ onClose }: { onClose: () => void }) {
  const {
    friends,
    sentFriendRequests,
    sendFriendRequest,
    searchProfiles,
    friendRequests,
  } = useStartrack();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Awaited<ReturnType<typeof searchProfiles>>>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchedQuery, setSearchedQuery] = useState("");
  const normalizedQuery = query.trim();
  const isSearching =
    loading ||
    (normalizedQuery.replace(/^@/, "").length >= 2 &&
      normalizedQuery !== searchedQuery);

  useEffect(() => {
    if (normalizedQuery.replace(/^@/, "").length < 2) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setSearchError("");
      void searchProfiles(normalizedQuery)
        .then((profiles) => {
          if (active) {
            setResults(profiles);
            setSearchedQuery(normalizedQuery);
          }
        })
        .catch((error: unknown) => {
          if (active) {
            setSearchedQuery(normalizedQuery);
            setSearchError(
              error instanceof Error ? error.message : "La recherche a échoué.",
            );
            setResults([]);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [normalizedQuery, searchProfiles]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-friend-title"
        className="startrack-enter w-full max-w-[393px] rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="add-friend-title"
            className="font-display text-[22px] text-text-main"
          >
            Ajouter un ami
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
          </button>
        </div>

        <input
          autoFocus
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Rechercher un identifiant public"
          placeholder="Rechercher un @identifiant"
          className="h-11 w-full rounded-full bg-[#ffdbea] px-4 text-sm text-text-form outline-none placeholder:text-text-form/80"
        />

        <div className="mt-4 max-h-[45vh] space-y-2 overflow-y-auto">
          {normalizedQuery.replace(/^@/, "").length < 2 ? (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Saisis au moins deux caractères de l’identifiant public.
            </p>
          ) : isSearching ? (
            <p role="status" className="py-3 text-center text-sm text-bg-light/60">
              Recherche…
            </p>
          ) : searchError ? (
            <p role="alert" className="py-3 text-center text-sm text-action-error">
              {searchError}
            </p>
          ) : results.length === 0 ? (
            <p className="py-3 text-center text-sm text-bg-light/60">
              Aucun profil trouvé.
            </p>
          ) : (
            results.map((friend) => {
              const isFriend = friends.some((item) => item.id === friend.id);
              const requestSent = sentFriendRequests.some(
                (item) => item.id === friend.id,
              );
              const requestReceived = friendRequests.some(
                (request) => request.sender.id === friend.id,
              );
              const disabled = isFriend || requestSent || requestReceived;

              return (
                <div
                  key={friend.id}
                  className="flex items-center gap-3 rounded-2xl p-2"
                >
                  <FriendAvatar
                    friend={friend}
                    className="h-11 w-11 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-bg-light">
                      {friend.name}
                    </p>
                    <p className="truncate text-xs text-bg-light/60">
                      {friend.handle}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => sendFriendRequest(friend)}
                    className="shrink-0 rounded-full bg-action-main px-3 py-1.5 text-xs text-bg-light disabled:bg-white/10 disabled:text-bg-light/60"
                  >
                    {isFriend
                      ? "Déjà ami"
                      : requestSent
                        ? "Demande envoyée"
                        : requestReceived
                          ? "Demande reçue"
                        : "Ajouter"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
