import Link from "next/link";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { AlbumCoverImage } from "@/components/ui/AlbumCoverImage";
import { FriendAvatar } from "@/components/ui/FriendAvatar";
import type { Review } from "@/types/startrack";

export function FriendActivityAlbumCard({
  review,
}: {
  review: Review | null;
}) {
  const album = review?.album;
  const cover = (
    <div className="relative aspect-square w-full overflow-hidden rounded-[28px] bg-[#dfe2e7]">
      {album?.coverUrl ? (
        <AlbumCoverImage src={album.coverUrl} alt="" placeholderSize={20} />
      ) : (
        <div className="flex h-full items-center justify-center">
          <ImagePlaceholder size={20} />
        </div>
      )}
      {review && (
        <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-full bg-bg-dark/75 px-1.5 py-0.5 text-[10px] text-bg-light">
            <span className="text-[#f3d529]">★</span>
            {Math.round(review.rating * 2)}/10
          </span>
          <span className="h-6 w-6 overflow-hidden rounded-full border border-bg-dark">
            <FriendAvatar
              friend={{
                name: review.authorName,
                handle: review.authorHandle,
                avatarUrl: review.authorAvatarUrl ?? "",
              }}
              className="h-full w-full object-cover"
            />
          </span>
        </div>
      )}
    </div>
  );
  const details = album && (
    <div className="px-2 pt-1">
      <p className="truncate text-[13px] leading-5 text-bg-light">{album.title}</p>
      <p className="truncate text-[10px] leading-3 text-action-main">
        {album.artistName}
      </p>
    </div>
  );

  if (album?.coverUrl) {
    return (
      <Link
        href={`/album/${album.id}`}
        aria-label={`${album.title} par ${album.artistName}`}
        className="block min-w-0"
      >
        {cover}
        {details}
      </Link>
    );
  }

  return (
    <div role="img" aria-label="Aucune pochette d’album">
      {cover}
      {details}
    </div>
  );
}
