'use client';

import { useCallback } from 'react';
import { errorMessage } from '../errors';
import { toast } from '../feedback';

/**
 * Opens a signed address that has to be asked for first.
 * The tab is opened inside the click, otherwise the browser blocks it as a pop-up.
 */
export const useOpenFile = () =>
	useCallback(async (getUrl: () => Promise<string | undefined>, isDownload = true) => {
		const tab = isDownload ? null : window.open('', '_blank');
		if (tab) tab.opener = null;
		try {
			const url = await getUrl();
			if (!url) throw new Error('The file did not open. Try again.');
			(tab ?? window).location.href = url;
			return true;
		} catch (error) {
			tab?.close();
			toast(errorMessage(error), 'error');
			return false;
		}
	}, []);
