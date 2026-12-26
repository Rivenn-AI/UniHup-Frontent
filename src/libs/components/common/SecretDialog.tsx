'use client';

import { toast } from '@/libs/feedback';
import { Dialog } from './Dialog';

/** Values the API gives only once: a temporary password or an activation code. */
export function SecretDialog({
	title,
	note,
	items,
	onClose,
}: {
	title: string;
	note: string;
	items: { label: string; value: string }[];
	onClose: () => void;
}) {
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(items.map((item) => `${item.label}: ${item.value}`).join('\n'));
			toast('Copied');
		} catch {
			toast('Your browser did not allow copying. Select the text by hand.', 'error');
		}
	};
	return (
		<Dialog title={title} onClose={onClose}>
			<dl className="facts">
				{items.map((item) => (
					<div key={item.label}>
						<dt>{item.label}</dt>
						<dd className="secret">{item.value}</dd>
					</div>
				))}
			</dl>
			<p>{note}</p>
			<button className="btn btn--primary" onClick={() => void copy()}>
				Copy
			</button>
		</Dialog>
	);
}
