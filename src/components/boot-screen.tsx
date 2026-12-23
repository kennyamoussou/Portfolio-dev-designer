import type { CSSProperties } from 'react';
import PixelLogo from '@/components/ui/pixel-logo';
import { THEME } from '@/data/site';

/**
 * Pixel-styled boot screen shown while the portfolio bundle and the Supabase
 * projects are loading. Rendered on the server as well, so the first paint is
 * branded instead of an empty page. The accent is set inline so the logo is
 * already in colour before the client applies the theme.
 */
export default function BootScreen() {
	const themeStyle = THEME.accent
		? ({ '--color-accent': THEME.accent } as CSSProperties)
		: undefined;

	return (
		<div
			role="status"
			aria-label="Chargement du portfolio"
			style={themeStyle}
			className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink px-6 text-paper"
		>
			<PixelLogo className="h-10 w-auto" />
			<p
				aria-hidden="true"
				className="flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-stone"
			>
				<span>Chargement</span>
				<span className="flex gap-1">
					{[0, 1, 2, 3].map((i) => (
						<span
							key={i}
							className="h-2 w-2 animate-blink bg-accent motion-reduce:animate-none"
							style={{ animationDelay: `${i * 180}ms` }}
						/>
					))}
				</span>
			</p>
		</div>
	);
}
