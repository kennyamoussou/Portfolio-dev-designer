import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export interface LightboxImage {
	src: string;
	alt: string;
}

interface ImageLightboxProps {
	/** Project name shown in the title bar. */
	title: string;
	images: LightboxImage[];
	/** Index of the image currently enlarged. */
	index: number;
	onClose: () => void;
	onNavigate: (index: number) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Full-screen viewer opened by clicking an image in a project. */
export default function ImageLightbox({
	title,
	images,
	index,
	onClose,
	onNavigate,
}: ImageLightboxProps) {
	const rootRef = useRef<HTMLDivElement>(null);
	const closeRef = useRef<HTMLButtonElement>(null);
	const total = images.length;
	const image = images[index];

	// Focus the close button when opening, and give focus back to the clicked image on close
	useEffect(() => {
		const previous = document.activeElement as HTMLElement | null;
		closeRef.current?.focus({ preventScroll: true });
		return () => previous?.focus({ preventScroll: true });
	}, []);

	// Keyboard: Esc closes the viewer, arrows move between the project's images
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				onClose();
			} else if (event.key === 'ArrowRight') {
				event.preventDefault();
				onNavigate((index + 1) % total);
			} else if (event.key === 'ArrowLeft') {
				event.preventDefault();
				onNavigate((index - 1 + total) % total);
			} else if (event.key === 'Tab' && rootRef.current) {
				const focusable = rootRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
				const first = focusable[0];
				const last = focusable[focusable.length - 1];
				if (event.shiftKey && document.activeElement === first) {
					event.preventDefault();
					last?.focus();
				} else if (!event.shiftKey && document.activeElement === last) {
					event.preventDefault();
					first?.focus();
				}
			}
		};

		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [index, total, onClose, onNavigate]);

	if (!image) return null;

	const prev = (index - 1 + total) % total;
	const next = (index + 1) % total;

	return createPortal(
		<div
			ref={rootRef}
			role="dialog"
			aria-modal="true"
			aria-label={`Image ${index + 1} sur ${total} — ${title}`}
			className="fixed inset-0 z-[80] flex flex-col bg-ink/95 text-paper backdrop-blur-sm"
		>
			{/* Title bar */}
			<div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line px-4 text-[11px] uppercase tracking-[0.2em]">
				<span className="flex min-w-0 items-center gap-2">
					<span className="h-2 w-2 shrink-0 bg-accent" aria-hidden="true" />
					<span className="truncate">{title}</span>
				</span>
				<span className="hidden shrink-0 tabular-nums text-stone sm:block">
					{pad(index + 1)} / {pad(total)}
				</span>
				<button
					ref={closeRef}
					type="button"
					onClick={onClose}
					aria-label="Fermer l'image"
					data-cursor="Fermer"
					className="shrink-0 cursor-pointer border border-paper px-3 py-1.5 uppercase transition-colors hover:bg-paper hover:text-ink"
				>
					× Fermer
				</button>
			</div>

			{/* Image — clicking the dark area around it closes the viewer */}
			<div
				className="relative flex min-h-0 flex-1 items-center justify-center p-4 md:p-12"
				onClick={onClose}
			>
				<img
					key={image.src}
					src={image.src}
					alt={image.alt}
					className="max-h-full max-w-full select-none object-contain"
					onClick={(event) => event.stopPropagation()}
				/>

				{total > 1 && (
					<>
						<button
							type="button"
							onClick={(event) => {
								event.stopPropagation();
								onNavigate(prev);
							}}
							aria-label="Image précédente"
							data-cursor="Précédent"
							className="absolute left-2 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center border border-paper bg-ink/70 text-lg transition-colors hover:bg-paper hover:text-ink md:left-4"
						>
							←
						</button>
						<button
							type="button"
							onClick={(event) => {
								event.stopPropagation();
								onNavigate(next);
							}}
							aria-label="Image suivante"
							data-cursor="Suivant"
							className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center border border-paper bg-ink/70 text-lg transition-colors hover:bg-paper hover:text-ink md:right-4"
						>
							→
						</button>
					</>
				)}
			</div>

			{/* Caption */}
			<div className="flex h-10 shrink-0 items-center justify-between gap-4 border-t border-line px-4 text-[10px] uppercase tracking-[0.2em] text-stone">
				<span className="truncate">{image.alt}</span>
				<span className="hidden shrink-0 md:block">[←] [→] naviguer · [Esc] fermer</span>
			</div>
		</div>,
		document.body
	);
}
