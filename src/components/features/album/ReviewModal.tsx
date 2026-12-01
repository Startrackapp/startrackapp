"use client";

import { useState } from "react";
import type { AlbumSummary, Review, Track } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { StarIcon } from "@/components/ui/RatingStars";

const AVAILABLE_TAGS = ["Chef-d'œuvre", "En boucle", "Chill", "Émouvant", "Énergie"];

interface ReviewModalProps {
  album: AlbumSummary;
  tracks: Track[];
  open: boolean;
  onClose: () => void;
  review?: Review;
}

export function ReviewModal({
  album,
  tracks,
  open,
  onClose,
  review,
}: ReviewModalProps) {
  const { addReview, updateReview } = useStartrack();
  const [rating, setRating] = useState(review?.rating ?? 2.5);
  const [comment, setComment] = useState(review?.comment ?? "");
  const [selectedTrack, setSelectedTrack] = useState(
    review?.targetTrackTitle ?? "",
  );
  const [showTrackPicker, setShowTrackPicker] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>(
    review?.tags ?? ["En boucle"],
  );

  if (!open) return null;

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = () => {
    if (review) {
      updateReview(review.id, {
        rating,
        comment,
        targetTrackTitle: selectedTrack.trim() || null,
        tags: selectedTags,
      });
    } else {
      addReview({
        album,
        rating,
        comment: comment || "Super écoute !",
        targetTrackTitle: selectedTrack.trim() || undefined,
        tags: selectedTags,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-modal-title"
        className="w-full max-w-[393px] rounded-t-[30px] bg-bg-dark border-t border-stroke-default/30 p-5 pb-8 space-y-5"
      >
        <div className="flex items-center justify-between">
          <span
            id="review-modal-title"
            className="text-xs text-bg-light/60 truncate max-w-[260px]"
          >
            {review ? "Modifier mon avis" : "Noter"} · {album.title}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="glass-circle w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
          </button>
        </div>

        <label className="flex flex-col items-center gap-3 py-1">
          <span className="inline-flex items-center gap-2 text-lg text-bg-light">
            <StarIcon filled size={24} />
            {Math.round(rating * 2)}/10
          </span>
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={Math.round(rating * 2)}
            onChange={(event) => setRating(Number(event.target.value) / 2)}
            aria-label="Note sur 10"
            className="w-full accent-action-main"
          />
        </label>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl text-bg-light">Commentaires</h2>
            <button
              type="button"
              onClick={() => setShowTrackPicker((v) => !v)}
              className="px-3 py-1 rounded-full text-xs border border-stroke-default/40 text-text-main hover:border-action-main cursor-pointer"
            >
              <span className="inline-flex items-center gap-1">
                <img src="/icons/plus.svg" alt="" width="12" height="12" />
                chanson
              </span>
            </button>
          </div>

          {showTrackPicker && tracks.length === 0 && (
            <input
              type="text"
              value={selectedTrack}
              onChange={(event) => setSelectedTrack(event.target.value)}
              aria-label="Morceau ciblé (optionnel)"
              placeholder="Morceau ciblé (optionnel)"
              className="w-full rounded-xl bg-[#2E2E2E] border border-stroke-default/30 px-3 py-2 text-xs text-bg-light outline-none"
            />
          )}

          {showTrackPicker && tracks.length > 0 && (
            <select
              value={selectedTrack}
              onChange={(event) => {
                setSelectedTrack(event.target.value);
                setShowTrackPicker(false);
              }}
              className="w-full rounded-xl bg-[#2E2E2E] border border-stroke-default/30 px-3 py-2 text-xs text-bg-light outline-none"
            >
              <option value="">Cibler un morceau (optionnel)</option>
              {tracks.map((t) => (
                <option key={t.id} value={t.title}>
                  {t.number}. {t.title}
                </option>
              ))}
            </select>
          )}

          <div className="rounded-[20px] border border-white/15 bg-[#2B2B2B] p-3.5 focus-within:border-text-main">
            {selectedTrack && (
              <div className="mb-2 flex">
                <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-action-main/35 bg-action-main/10 px-3 py-1 text-xs text-action-main">
                  <span aria-hidden="true">♫</span>
                  <span className="truncate">{selectedTrack}</span>
                  <button
                    type="button"
                    aria-label="Retirer le morceau ciblé"
                    onClick={() => setSelectedTrack("")}
                    className="ml-1 leading-none"
                  >
                    ×
                  </button>
                </span>
              </div>
            )}
            <textarea
              rows={4}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Écris tes pensées ici..."
              className="w-full resize-y bg-transparent p-0 text-sm text-bg-light placeholder:text-bg-light/40 outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {AVAILABLE_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                    active
                      ? "bg-text-main/20 border-text-main text-text-main"
                      : "border-white/20 text-bg-light/70"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="w-full h-12 rounded-full bg-action-main text-bg-light text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
        >
          {review ? "Enregistrer les modifications" : "Publier mon avis"}
        </button>
      </div>
    </div>
  );
}