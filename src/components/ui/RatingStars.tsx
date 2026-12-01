import Image from "next/image";

interface RatingStarsProps {
  rating: number;
  size?: number;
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
}: RatingStarsProps) {
  const score = Math.round(rating * 2);

  return (
    <span
      className="inline-flex items-center gap-1"
      role="img"
      aria-label={`Note : ${score} sur 10`}
    >
      <StarIcon filled size={size} />
      <span>{score}/10</span>
    </span>
  );
}
