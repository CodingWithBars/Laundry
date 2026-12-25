import Image from "next/image";
import { BRAND_LOGO, BRAND_NAME } from "@/lib/brand";

export function BrandLogo({
  size = 40,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={BRAND_LOGO}
      alt={`${BRAND_NAME} logo`}
      width={size}
      height={size}
      className={`rounded-full bg-white object-cover ring-1 ring-black/5 ${className}`}
      priority
    />
  );
}
