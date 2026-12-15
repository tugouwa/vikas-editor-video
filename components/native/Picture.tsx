import { imageDerivatives } from "@/lib/images";

type Props = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  loading?: "lazy" | "eager";
  className?: string;
  sizes?: string;
};

/** An <img> that picks up the prebuild's AVIF/WebP variants when the manifest has them. */
export function Picture({ src, alt, width, height, loading = "lazy", className, sizes }: Props) {
  const derived = imageDerivatives(src);
  const intrinsicWidth = derived?.width ?? width;
  const intrinsicHeight = derived?.height ?? height;
  const img = (
    <img
      src={src}
      alt={alt}
      loading={loading}
      width={intrinsicWidth}
      height={intrinsicHeight}
      className={className}
    />
  );
  if (!derived) return img;
  return (
    <picture>
      {derived.sources.map((source) => (
        <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
      ))}
      {img}
    </picture>
  );
}
