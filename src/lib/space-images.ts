// Photos of each space live in public/spaces/<slug>.jpg, where the slug is
// the space's name in lower case with dashes (e.g. "Meeting Room" ->
// meeting-room.jpg). To add a photo for a new space, drop a file with that
// name into public/spaces and list it here.
const PHOTOS = new Set(["indoor-hall", "outdoor-space", "dressing-room", "kitchen"]);

export function spaceSlug(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function spacePhoto(name: string): string | null {
  const slug = spaceSlug(name);
  return PHOTOS.has(slug) ? `/spaces/${slug}.jpg` : null;
}
