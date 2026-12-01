"use client";

import { useEffect, useRef, useState } from "react";
import type { AlbumSummary, Review, Track } from "@/types/startrack";
import { useStartrack } from "@/lib/store";
import { StarIcon } from "@/components/ui/RatingStars";

const AVAILABLE_TAGS = ["Chef-d'œuvre", "En boucle", "Chill", "Émouvant", "Énergie"];

interface ReviewCommentEditorProps {
  comment: string;
  selectedTrack: string;
  onCommentChange: (comment: string) => void;
  onRemoveTrack: () => void;
}

function ReviewCommentEditor({
  comment,
  selectedTrack,
  onCommentChange,
  onRemoveTrack,
}: ReviewCommentEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionRef = useRef<Range | null>(null);
  const removeTrackRef = useRef(onRemoveTrack);
  const initialValuesRef = useRef({ comment, selectedTrack });

  useEffect(() => {
    removeTrackRef.current = onRemoveTrack;
  }, [onRemoveTrack]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.textContent = initialValuesRef.current.comment;
    syncTrackChip(
      editor,
      initialValuesRef.current.selectedTrack,
      removeTrackRef.current,
      null,
    );
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const range =
      selectionRef.current &&
      editor.contains(selectionRef.current.commonAncestorContainer)
        ? selectionRef.current
        : null;
    const caret = syncTrackChip(
      editor,
      selectedTrack,
      removeTrackRef.current,
      range,
    );
    if (caret) selectionRef.current = caret;
  }, [selectedTrack]);

  const rememberSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return;

    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      selectionRef.current = range.cloneRange();
    }
  };

  const handleInput = () => {
    const editor = editorRef.current;
    if (!editor) return;

    const textOnly = editor.cloneNode(true) as HTMLDivElement;
    textOnly
      .querySelectorAll("[data-track-chip], [data-track-spacer]")
      .forEach((node) => node.remove());
    onCommentChange(textOnly.innerText);
    rememberSelection();
  };

  return (
    <div className="relative">
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label="Commentaires"
        aria-multiline="true"
        onInput={handleInput}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onFocus={rememberSelection}
        onBlur={rememberSelection}
        className="min-h-[120px] w-full whitespace-pre-wrap break-words rounded-[20px] bg-transparent text-sm text-bg-light outline-none"
      />
      {!comment.trim() && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 text-sm text-bg-light/40 ${
            selectedTrack ? "top-8" : "top-0"
          }`}
        >
          Écris tes pensées ici...
        </span>
      )}
    </div>
  );
}

function syncTrackChip(
  editor: HTMLDivElement,
  selectedTrack: string,
  onRemoveTrack: () => void,
  savedRange: Range | null,
): Range | null {
  const existingChip = editor.querySelector<HTMLElement>("[data-track-chip]");
  if (!selectedTrack) {
    existingChip?.remove();
    editor.querySelector("[data-track-spacer]")?.remove();
    return null;
  }

  if (existingChip) {
    const title = existingChip.querySelector("[data-track-title]");
    if (title) title.textContent = selectedTrack;
    return null;
  }

  const chip = document.createElement("span");
  chip.dataset.trackChip = "true";
  chip.contentEditable = "false";
  chip.className =
    "inline-flex max-w-full items-center gap-1.5 rounded-full border border-action-main/35 bg-action-main/10 px-3 py-1 align-middle text-xs text-action-main";
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = "♫";
  const title = document.createElement("span");
  title.dataset.trackTitle = "true";
  title.className = "truncate";
  title.textContent = selectedTrack;
  chip.append(icon, title);

  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.setAttribute("aria-label", "Retirer le morceau ciblé");
  removeButton.className = "ml-1 leading-none";
  removeButton.textContent = "×";
  removeButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onRemoveTrack();
  });
  chip.appendChild(removeButton);

  const spacer = document.createElement("span");
  spacer.dataset.trackSpacer = "true";
  spacer.contentEditable = "false";
  spacer.textContent = "\u00a0";

  const range =
    savedRange && editor.contains(savedRange.commonAncestorContainer)
      ? savedRange.cloneRange()
      : null;
  if (range) {
    range.collapse(false);
    range.insertNode(chip);
    const afterChip = document.createRange();
    afterChip.setStartAfter(chip);
    afterChip.collapse(true);
    afterChip.insertNode(spacer);

    const caret = document.createRange();
    caret.setStartAfter(spacer);
    caret.collapse(true);
    return caret.cloneRange();
  } else {
    editor.insertBefore(spacer, editor.firstChild);
    editor.insertBefore(chip, spacer);
  }
  return null;
}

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
            <ReviewCommentEditor
              comment={comment}
              selectedTrack={selectedTrack}
              onCommentChange={setComment}
              onRemoveTrack={() => setSelectedTrack("")}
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