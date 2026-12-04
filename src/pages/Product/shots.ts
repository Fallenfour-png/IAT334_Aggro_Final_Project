/**
 * Product screenshots come in several widths (lossless WebP, `name-<width>.webp`) so the browser
 * picks one close to the size it draws. Shrinking a single huge file 3-4x made the small UI text blurry.
 */
const files = import.meta.glob('../../assets/marketing/shots/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface Shot {
  src: string;
  srcSet: string;
}

export function shot(name: string): Shot {
  const variants = Object.entries(files)
    .map(([path, url]) => ({ m: path.match(/\/([a-z0-9-]+)-(\d+)\.webp$/), url }))
    .filter((v) => v.m?.[1] === name)
    .map((v) => ({ w: Number(v.m![2]), url: v.url }))
    .sort((a, b) => a.w - b.w);
  if (!variants.length) throw new Error(`Missing screenshot: ${name}`);
  return { src: variants[variants.length - 1].url, srcSet: variants.map((v) => `${v.url} ${v.w}w`).join(', ') };
}

/** Width / height of each screenshot (all variants share it). */
const ASPECT: Record<string, number> = {
  'home-dashboard': 2880 / 2000,
  'feature-planner': 2880 / 2000,
  // Captured from the live app at 2x (1440-wide viewport)
  'feature-find': 2880 / 1800,
  'add-game': 2880 / 1626,
  'add-goal': 2880 / 1626,
  'connect-tiktok': 2880 / 1626,
  'planner-add': 2880 / 1626,
  // From Figma
  'connect-overview': 2000 / 1130,
  'analytics-insights': 2000 / 1130,
  // Lo-fi work from Figma ("Lofi work" canvas)
  'lofi-home': 2880 / 3108,
  'lofi-planner': 2880 / 2048,
  'lofi-analytics': 2880 / 2048,
  'lofi-connect': 2880 / 2048,
  // Live captures for the wireframe comparison (1440 x 1000 at 2x)
  'final-home': 2880 / 2000,
  'final-planner': 2880 / 2000,
  'final-analytics': 2880 / 2000,
  'final-connect': 2880 / 2000,
};

export interface Zoom {
  w: string;
  h: string;
  left: string;
  top: string;
}

/**
 * Zoom a frame in on part of a screenshot so its UI text is readable: show the area starting at
 * (x, y) (fractions of the image) that is `width` of the image wide, in a frame of `frame` aspect.
 */
export function zoom(name: string, frame: number, x: number, y: number, width: number): Zoom {
  const pct = (n: number) => `${+(n * 100).toFixed(2)}%`;
  const h = frame / (width * ASPECT[name]);
  return { w: pct(1 / width), h: pct(h), left: pct(-x / width), top: pct(-y * h) };
}

/** `sizes` for a slot: its drawn width at the 1440 layout and at 1920 (where the column grows to 1440). */
export const sizes = (at1440: number, at1920: number) => `(min-width: 1680px) ${at1920}px, (min-width: 1200px) ${at1440}px, 100vw`;
