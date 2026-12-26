'use client';

import { useEffect, useState } from 'react';

/** Searches when typing stops, so every key does not become a request. */
export function SearchBox({ label, onSearch }: { label: string; onSearch: (text: string) => void }) {
	const [text, setText] = useState<string | null>(null);
	useEffect(() => {
		if (text === null) return;
		const timer = setTimeout(() => onSearch(text.trim()), 350);
		return () => clearTimeout(timer);
		// Only typing starts a search, not a new callback from the parent.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [text]);
	return (
		<input
			type="search"
			className="search"
			aria-label={label}
			placeholder={label}
			value={text ?? ''}
			onChange={(event) => setText(event.target.value)}
		/>
	);
}
