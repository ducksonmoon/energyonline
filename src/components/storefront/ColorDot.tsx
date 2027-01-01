import Image from "next/image";

/** A color as a dot; a pattern shows a bit of its photo. Its name has to be beside it or in a label. */
export function ColorDot({
  hex,
  photo,
  size = 14,
  faded = false,
}: {
  hex: string | null;
  photo?: string | null;
  size?: number;
  faded?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-block flex-none overflow-hidden rounded-full border border-black/25 ${faded ? "opacity-35" : ""}`}
      style={{
        width: size,
        height: size,
        background: hex ?? (photo ? "#fff" : "linear-gradient(135deg, #d9d7d1 50%, #8f8d87 50%)"),
      }}
    >
      {!hex && photo && <Image src={photo} alt="" fill sizes="48px" className="scale-[2.2] object-cover" />}
    </span>
  );
}
