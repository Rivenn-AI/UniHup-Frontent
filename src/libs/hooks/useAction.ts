'use client';

import { useCallback, useState } from 'react';
import { errorMessage } from '../errors';
import { toast } from '../feedback';

/** Runs one change at a time, reports how it went and says whether it worked. */
export const useAction = () => {
	const [busy, setBusy] = useState(false);
	const run = useCallback(async (work: () => Promise<unknown>, done?: string) => {
		setBusy(true);
		try {
			await work();
			if (done) toast(done);
			return true;
		} catch (error) {
			toast(errorMessage(error), 'error');
			return false;
		} finally {
			setBusy(false);
		}
	}, []);
	return { busy, run };
};
