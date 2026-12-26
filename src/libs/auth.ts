import { useSyncExternalStore } from 'react';

const TOKEN = 'unihub.accessToken';
const UNIVERSITY = 'unihub.universityCode';
const CHANGED = 'unihub:auth';

const getToken = () => localStorage.getItem(TOKEN);

export const setToken = (token: string | null) => {
	if (token) localStorage.setItem(TOKEN, token);
	else localStorage.removeItem(TOKEN);
	window.dispatchEvent(new Event(CHANGED));
};

/** Forgets a refused token, unless the person has already signed in again with a new one. */
export const dropToken = (token: string) => {
	if (getToken() === token) setToken(null);
};

/** Not secret: kept so that people choose their university once per browser. */
export const readUniversityCode = () => localStorage.getItem(UNIVERSITY) ?? '';
export const saveUniversityCode = (code: string) => localStorage.setItem(UNIVERSITY, code);

const subscribe = (onChange: () => void) => {
	window.addEventListener(CHANGED, onChange);
	window.addEventListener('storage', onChange);
	return () => {
		window.removeEventListener(CHANGED, onChange);
		window.removeEventListener('storage', onChange);
	};
};

/** `undefined` until the browser has read the token, `null` for a guest. The server checks the token itself. */
export const useToken = () => useSyncExternalStore<string | null | undefined>(subscribe, getToken, () => undefined);
