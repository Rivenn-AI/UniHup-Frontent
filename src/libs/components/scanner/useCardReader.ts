import { useEffect } from 'react';

/** A USB card reader works as a keyboard: it types the number very fast and presses Enter. */
const MAX_GAP_MS = 100;

export const useCardReader = (onCard: (cardNo: string) => void) => {
	useEffect(() => {
		let typed = '';
		let lastAt = 0;
		const onKey = (event: KeyboardEvent) => {
			if (event.timeStamp - lastAt > MAX_GAP_MS) typed = '';
			lastAt = event.timeStamp;
			if (/^[0-9a-f]$/i.test(event.key)) typed += event.key;
			else if (event.key === 'Enter') {
				if (/^[0-9a-f]{8,32}$/i.test(typed)) {
					event.preventDefault();
					onCard(typed.toUpperCase());
				}
				typed = '';
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [onCard]);
};
