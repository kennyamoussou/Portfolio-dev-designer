import mediaData from './media.json';

/**
 * Photos of the hero (project screenshots), the "À propos" portrait and the
 * testimonials. Edit `media.json` directly: paths are relative to `public/`
 * (e.g. `/projets/dmbtp/site-01-accueil.webp`).
 */
export interface MediaImage {
	src: string;
	alt: string;
}

export const media = mediaData as {
	hero: MediaImage[];
	about: MediaImage;
	testimonials: MediaImage[];
};
