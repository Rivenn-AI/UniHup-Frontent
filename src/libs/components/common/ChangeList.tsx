import { formatDateTime } from '@/libs/config';
import type { AuditLog } from '@/libs/types';

const words = (name: string) => name.replace(/_/g, ' ').toLowerCase();
/** courseTitle -> course title */
const fieldName = (name: string) => name.replace(/([A-Z])/g, ' $1').toLowerCase();

const read = (text: string | null): Record<string, unknown> => {
	try {
		const value: unknown = text ? JSON.parse(text) : {};
		return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
	} catch {
		return {};
	}
};
const show = (value: unknown) => {
	if (value == null || value === '') return 'empty';
	const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
	return text.length > 120 ? `${text.slice(0, 120)}…` : text;
};

/** Who changed what, from the audit log. */
export function ChangeList({ list }: { list: AuditLog[] }) {
	if (!list.length) return <p className="muted">Nothing has changed yet.</p>;
	return (
		<ul className="changes">
			{list.map((item) => {
				const before = read(item.auditBefore);
				const after = read(item.auditAfter);
				// Forms send every field: only the ones with a new value are worth reading.
				const keys = Object.keys(after).filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
				return (
					<li key={item._id}>
						<p>
							<strong>{item.actorData?.memberFullName ?? 'Unknown'}</strong> {words(item.auditAction)}{' '}
							{words(item.auditGroup)}
						</p>
						<p className="muted">
							{formatDateTime(item.createdAt)}
							{item.auditIp && `, ${item.auditIp}`}
						</p>
						{keys.length > 0 && (
							<details>
								<summary>{keys.map(fieldName).join(', ')}</summary>
								<dl>
									{keys.map((key) => (
										<div key={key}>
											<dt>{fieldName(key)}</dt>
											<dd>
												{key in before && <del>{show(before[key])}</del>} {show(after[key])}
											</dd>
										</div>
									))}
								</dl>
							</details>
						)}
					</li>
				);
			})}
		</ul>
	);
}
