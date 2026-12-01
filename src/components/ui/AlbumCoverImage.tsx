"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";

export function AlbumCoverImage({
  src,
  alt,
  imageClassName = "",
  placeholderSize = 24,
}: {
  src: string;
  alt: string;
  imageClassName?: string;
  placeholderSize?: number;
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const loaded = loadedSrc === src;
  const failed = failedSrc === src;

  useEffect(() => {
    const image = imageRef.current;
    if (!image?.complete) return;
    if (image.naturalWidth > 0) setLoadedSrc(src);
    else setFailedSrc(src);
  }, [src]);

  if (!src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <ImagePlaceholder size={placeholderSize} />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden">
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-white/10"
        />
      )}
      {failed ? (
        <div className="flex h-full items-center justify-center">
          <ImagePlaceholder size={placeholderSize} />
        </div>
      ) : (
        <img
          ref={imageRef}
          src={src}
          alt={alt}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={`h-full w-full object-cover transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${imageClassName}`}
        />
      )}
    </div>
  );
}
