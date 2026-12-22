/**
 * Public address of the deployed site (no trailing slash), from VITE_SITE_URL.
 * Empty until the site is online: social meta tags then fall back to
 * root-relative URLs instead of pointing at a wrong domain.
 */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? "")
  .trim()
  .replace(/\/+$/, "");

/** Turns a site path ("/og-image.jpg") into an absolute URL when SITE_URL is set. */
export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
