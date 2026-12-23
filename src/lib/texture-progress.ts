import { useSyncExternalStore } from 'react';
import { DefaultLoadingManager } from 'three';

/**
 * Tiny replacement for drei's `useProgress`: tracks the files loaded by three's
 * `DefaultLoadingManager` (all `useLoader` textures) so the hero loader can
 * show a percentage without pulling the whole drei package into the bundle.
 */
let progress = 0;
const listeners = new Set<() => void>();

function update(value: number) {
	const next = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
	if (next === progress) return;
	progress = next;
	for (const listener of listeners) listener();
}

DefaultLoadingManager.onStart = () => update(0);
DefaultLoadingManager.onProgress = (_url, loaded, total) => {
	update(total > 0 ? (loaded / total) * 100 : 0);
};
DefaultLoadingManager.onLoad = () => update(100);

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

const getSnapshot = () => progress;
const getServerSnapshot = () => 0;

/** Load percentage (0–100) of the files currently loaded by three. */
export default function useTextureProgress(): number {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
