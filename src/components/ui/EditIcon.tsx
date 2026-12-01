export function EditIcon({
  size = 18,
  strokeWidth = 2,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="none"
    >
      <path
        d="M11.8731 2.9803L15.0158 6.11682M13.2064 1.64959C14.0743 0.783469 15.4813 0.783469 16.3491 1.64959C17.217 2.51572 17.217 3.91998 16.3491 4.78611L4.11112 17H1V13.832L13.2064 1.64959Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
