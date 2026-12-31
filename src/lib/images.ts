import type { ImageMetadata } from 'astro';

const files = import.meta.glob<ImageMetadata>('/src/assets/images/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', {
  eager: true,
  import: 'default',
});
const warned = new Set<string>();

/** Findet zum Pfad aus den JSON-Dateien („/images/bands/rogers.jpg“) die Datei in src/assets. */
export function resolveImage(path: string): ImageMetadata | null {
  const image = files[`/src/assets${path}`] ?? null;
  if (!image && !warned.has(path)) {
    warned.add(path);
    console.warn(`[Bilder] fehlt: src/assets${path}`);
  }
  return image;
}

/**
 * Breite des Originals. Astro behält jedes Original im Build, sobald Code seine Maße direkt liest.
 * Auf der Kopie (Astro-intern: clone) passiert das nicht, das spart rund 45 MB.
 * Fehlt clone einmal, funktioniert alles weiter, nur größer.
 */
export function imageWidth(image: ImageMetadata): number {
  return ((image as ImageMetadata & { clone?: ImageMetadata }).clone ?? image).width;
}
