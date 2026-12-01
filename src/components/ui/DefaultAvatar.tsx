function getAvatarHueShift(handle: string) {
  const normalizedHandle = handle.trim().toLowerCase();
  if (!normalizedHandle || normalizedHandle === "@luuwzz") return 0;

  let hash = 0;
  for (const character of normalizedHandle) {
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) >>> 0;
  }

  return hash % 360;
}

export function DefaultAvatar({
  handle,
  className = "",
}: {
  handle: string;
  className?: string;
}) {
  return (
    <img
      src="/assets/avatar-base.png"
      alt=""
      aria-hidden="true"
      className={className}
      style={{ filter: `hue-rotate(${getAvatarHueShift(handle)}deg)` }}
    />
  );
}
