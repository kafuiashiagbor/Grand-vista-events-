import Image from "next/image";
import { spacePhoto } from "@/lib/space-images";

/** The space's photo, or a warm placeholder with its initial if there is none yet. */
export function SpacePhoto({ name, className = "", sizes = "320px" }: { name: string; className?: string; sizes?: string }) {
  const src = spacePhoto(name);
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-ochre/40 via-sand-deep to-clay/30 ${className}`}>
      {src ? (
        <Image src={src} alt={name} fill sizes={sizes} className="object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center font-display text-4xl text-bark-3/60">{name.charAt(0)}</span>
      )}
    </div>
  );
}
