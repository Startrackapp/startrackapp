import Image from "next/image";

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Image
      src="/assets/startrack-logo.png"
      alt="Logo Startrack"
      width={935}
      height={1321}
      style={{ width: size, height: "auto" }}
      preload
    />
  );
}