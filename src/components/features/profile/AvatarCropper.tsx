"use client";

import { useEffect, useRef, useState } from "react";

const CROP_SIZE = 256;
const OUTPUT_SIZE = 512;

interface CropOffset {
  x: number;
  y: number;
}

export function AvatarCropper({
  imageUrl,
  onCancel,
  onCrop,
}: {
  imageUrl: string;
  onCancel: () => void;
  onCrop: (croppedImage: string) => void;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<CropOffset>({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const dragStart = useRef<{ pointerX: number; pointerY: number; offset: CropOffset } | null>(
    null,
  );

  useEffect(() => {
    const nextImage = new Image();
    nextImage.onload = () => setImage(nextImage);
    nextImage.onerror = () => setError("Impossible de charger cette image.");
    nextImage.src = imageUrl;
  }, [imageUrl]);

  const baseScale = image
    ? Math.max(CROP_SIZE / image.naturalWidth, CROP_SIZE / image.naturalHeight)
    : 1;
  const imageWidth = image ? image.naturalWidth * baseScale * zoom : CROP_SIZE;
  const imageHeight = image ? image.naturalHeight * baseScale * zoom : CROP_SIZE;
  const maxOffsetX = Math.max(0, (imageWidth - CROP_SIZE) / 2);
  const maxOffsetY = Math.max(0, (imageHeight - CROP_SIZE) / 2);
  const boundedOffset = {
    x: Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x)),
    y: Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y)),
  };

  const cropImage = () => {
    if (!image) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Impossible de recadrer cette image.");
      return;
    }

    const left = (CROP_SIZE - imageWidth) / 2 + boundedOffset.x;
    const top = (CROP_SIZE - imageHeight) / 2 + boundedOffset.y;
    context.drawImage(
      image,
      left * (OUTPUT_SIZE / CROP_SIZE),
      top * (OUTPUT_SIZE / CROP_SIZE),
      imageWidth * (OUTPUT_SIZE / CROP_SIZE),
      imageHeight * (OUTPUT_SIZE / CROP_SIZE),
    );
    try {
      onCrop(canvas.toDataURL("image/jpeg", 0.9));
    } catch {
      setError("Impossible d’enregistrer cette image recadrée.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="avatar-crop-title"
        className="startrack-enter w-full max-w-[393px] rounded-t-[30px] border-t border-white/15 bg-bg-dark p-5 pb-8 sm:rounded-[30px]"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="avatar-crop-title" className="font-display text-[22px] text-text-main">
            Recadrer la photo
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onCancel}
            className="glass-circle flex h-9 w-9 items-center justify-center rounded-full"
          >
            <img src="/icons/croix.svg" alt="" width="12" height="12" />
          </button>
        </div>
        <p className="mb-4 text-center text-xs text-bg-light/65">
          Fais glisser la photo pour la cadrer.
        </p>
        <div
          className="relative mx-auto h-64 w-64 touch-none select-none overflow-hidden rounded-full border-2 border-text-main bg-black/40"
          onPointerDown={(event) => {
            if (!image) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            dragStart.current = {
              pointerX: event.clientX,
              pointerY: event.clientY,
              offset: boundedOffset,
            };
          }}
          onPointerMove={(event) => {
            const start = dragStart.current;
            if (!start) return;
            setOffset({
              x: Math.max(
                -maxOffsetX,
                Math.min(maxOffsetX, start.offset.x + event.clientX - start.pointerX),
              ),
              y: Math.max(
                -maxOffsetY,
                Math.min(maxOffsetY, start.offset.y + event.clientY - start.pointerY),
              ),
            });
          }}
          onPointerUp={() => {
            dragStart.current = null;
          }}
          onPointerCancel={() => {
            dragStart.current = null;
          }}
        >
          {image ? (
            <img
              src={imageUrl}
              alt="Aperçu du recadrage"
              draggable={false}
              className="pointer-events-none absolute max-w-none select-none"
              style={{
                width: imageWidth,
                height: imageHeight,
                left: `calc(50% + ${boundedOffset.x}px)`,
                top: `calc(50% + ${boundedOffset.y}px)`,
                transform: "translate(-50%, -50%)",
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-bg-light/70">
              {error || "Chargement…"}
            </div>
          )}
        </div>
        <label className="mt-5 block text-xs text-bg-light/70">
          Zoom
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            disabled={!image}
            aria-label="Zoom de la photo"
            className="mt-2 block w-full accent-action-main"
          />
        </label>
        {error && image && (
          <p role="alert" className="mt-3 text-xs text-action-error">
            {error}
          </p>
        )}
        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 flex-1 rounded-full border border-white/20 text-sm text-bg-light"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!image}
            onClick={cropImage}
            className="h-11 flex-1 rounded-full bg-action-main text-sm text-bg-light disabled:opacity-50"
          >
            Utiliser la photo
          </button>
        </div>
      </section>
    </div>
  );
}
