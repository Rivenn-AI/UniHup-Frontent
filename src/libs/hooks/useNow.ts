import { useEffect, useState } from 'react';

/** The current time, refreshed so that pages left open do not go stale. */
export const useNow = (everyMs = 30_000) => {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const timer = setInterval(() => setNow(Date.now()), everyMs);
		return () => clearInterval(timer);
	}, [everyMs]);
	return now;
};
