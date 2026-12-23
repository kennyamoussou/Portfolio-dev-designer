import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig, loadEnv, type PluginOption, type UserConfig } from 'vite';
import tsConfigPaths from 'vite-tsconfig-paths';

const REACT_DEDUPE = [
	'react',
	'react-dom',
	'react/jsx-runtime',
	'react/jsx-dev-runtime',
	'@tanstack/react-query',
	'@tanstack/query-core',
];

export default defineConfig(({ command, mode }) => {
	const isDevBuild = command === 'build' && mode === 'development';

	const plugins: PluginOption[] = [
		tailwindcss(),
		tsConfigPaths({ projects: ['./tsconfig.json'] }),
		tanstackStart({
			// Server code must never leak into the client bundle.
			importProtection: {
				behavior: 'error',
				client: {
					files: ['**/server/**'],
					specifiers: ['server-only'],
				},
			},
			server: { entry: 'server' },
		}),
	];

	// Production builds also emit the deployable server bundle (.output) with Nitro.
	if (command === 'build') {
		plugins.push(nitro({ defaultPreset: 'cloudflare-module' }));
	}
	plugins.push(viteReact());

	// VITE_* variables from .env / .env.local, available in every environment.
	const envDefine: Record<string, string> = {};
	for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), 'VITE_'))) {
		envDefine[`import.meta.env.${key}`] = JSON.stringify(value);
	}

	return {
		define: envDefine,
		...(isDevBuild
			? {
					environments: {
						client: { define: { 'process.env.NODE_ENV': JSON.stringify('development') } },
					},
					// `keepNames` is accepted at runtime by the build pipeline even though
					// the public Vite 8 type no longer lists it.
					esbuild: { keepNames: true } as unknown as UserConfig['esbuild'],
				}
			: {}),
		css: { transformer: 'lightningcss' as const },
		resolve: {
			alias: { '@': `${process.cwd()}/src` },
			dedupe: REACT_DEDUPE,
		},
		optimizeDeps: {
			// Pre-bundle the heavy dependencies listed explicitly, so Vite never
			// discovers them late and reloads the page mid-session.
			include: [
				'react',
				'react-dom',
				'react-dom/client',
				'react/jsx-runtime',
				'react/jsx-dev-runtime',
				'@tanstack/react-query',
				'@tanstack/react-router',
				'three',
				'@react-three/fiber',
				'@supabase/supabase-js',
				'sonner',
				'clsx',
				'tailwind-merge',
			],
			ignoreOutdatedRequests: true,
		},
		server: {
			host: '::',
			port: 8080,
			// Transform the first screen while the server starts, so the first
			// page load does not pay for it.
			warmup: {
				clientFiles: [
					'./src/routes/index.tsx',
					'./src/components/portfolio-app.tsx',
					'./src/components/photography-hero.tsx',
					'./src/components/work-section.tsx',
					'./src/components/ui/3d-gallery-photography.tsx',
				],
			},
			watch: {
				awaitWriteFinish: { stabilityThreshold: 1000, pollInterval: 100 },
			},
		},
		plugins,
	};
});
