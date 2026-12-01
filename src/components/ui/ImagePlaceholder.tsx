export function ImagePlaceholder({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="#79818a"
      strokeWidth="1.5"
    >
      <rect x="3" y="3" width="14" height="14" rx="1" />
      <circle cx="7" cy="7" r="1.2" />
      <path d="m4 15 4-4 2.5 2 2-2 3.5 4" />
    </svg>
  );
}
