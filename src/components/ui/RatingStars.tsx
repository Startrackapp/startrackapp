import Image from "next/image";

interface RatingStarsProps {
  rating: number;
  size?: number;
  onRatingChange?: (rating: number) => void;
}

export function StarIcon({
  filled,
  size,
}: {
  filled: boolean;
  size: number;
}) {
  return (
    <Image
      src={filled ? "/assets/star-filled.png" : "/assets/star-empty.png"}
      alt=""
      width={423}
      height={431}
      style={{ width: size, height: "auto" }}
    />
  );
}

export function RatingStars({
  rating,
  size = 16,
  onRatingChange,
}: RatingStarsProps) {
  return (
    <div
      className="inline-flex items-center gap-1.5"
      role={onRatingChange ? "group" : "img"}
      aria-label={`${rating} étoiles sur 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const image = <StarIcon filled={star <= rating} size={size} />;

        return onRatingChange ? (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange(star)}
            aria-label={`${star} ${star === 1 ? "étoile" : "étoiles"}`}
            aria-pressed={star === rating}
            className="cursor-pointer rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-main"
          >
            {image}
          </button>
        ) : (
          <span key={star} aria-hidden="true" className="inline-flex">
            {image}
          </span>
        );
      })}
    </div>
  );
}
