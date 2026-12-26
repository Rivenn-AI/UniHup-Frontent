'use client';

import { useEffect, useId, useRef } from 'react';

/** Opens on mount. The browser keeps the focus inside and closes it on Escape. */
export function Dialog({
	title,
	isWide,
	onClose,
	children,
}: {
	title: string;
	isWide?: boolean;
	onClose: () => void;
	children: React.ReactNode;
}) {
	const id = useId();
	const dialog = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => element?.close();
	}, []);
	return (
		<dialog
			ref={dialog}
			className={`dialog${isWide ? ' dialog--wide' : ''}`}
			aria-labelledby={id}
			onCancel={(event) => {
				// A file field sends its own cancel event up to here.
				if (event.target !== event.currentTarget) return;
				event.preventDefault();
				onClose();
			}}
		>
			<div className="row row--between">
				<h2 id={id}>{title}</h2>
				<button type="button" className="link" onClick={onClose}>
					Close
				</button>
			</div>
			{children}
		</dialog>
	);
}
