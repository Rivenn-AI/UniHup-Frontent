import { useLayoutEffect, useSyncExternalStore } from 'react';

const THEME = 'unihub.theme';
const CHANGED = 'unihub:theme';

const isNight = () => localStorage.getItem(THEME) === 'night';
const subscribe = (onChange: () => void) => {
	window.addEventListener(CHANGED, onChange);
	window.addEventListener('storage', onChange);
	return () => {
		window.removeEventListener(CHANGED, onChange);
		window.removeEventListener('storage', onChange);
	};
};

export const setNight = (on: boolean) => {
	localStorage.setItem(THEME, on ? 'night' : 'day');
	window.dispatchEvent(new Event(CHANGED));
};
/** The choice is kept in this browser. */
export const useNight = () => useSyncExternalStore(subscribe, isNight, () => false);

/** Gives the whole page its night look while `isAllowed`. */
export const useTheme = (isAllowed: boolean) => {
	const isOn = useNight() && isAllowed;
	useLayoutEffect(() => {
		if (!isOn) return;
		document.documentElement.dataset.theme = 'night';
		return () => {
			delete document.documentElement.dataset.theme;
		};
	}, [isOn]);
};
