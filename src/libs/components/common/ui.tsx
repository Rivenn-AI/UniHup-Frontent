'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useId } from 'react';
import { errorMessage } from '@/libs/errors';
import { Icon, type IconName } from './Icon';

/** The bird is decoration: the name next to it is what a screen reader needs. */
export function Logo({ height }: { height: number }) {
	return (
		<>
			<Image src="/logo.png" alt="" width={Math.round((height * 326) / 565)} height={height} loading="eager" />
			<span>Nexora</span>
		</>
	);
}

export function Loading({ label = 'Loading' }: { label?: string }) {
	return (
		<div className="loading" role="status">
			<span className="visually-hidden">{label}</span>
			<i />
			<i />
			<i />
		</div>
	);
}

export function Failed({ error, retry }: { error: unknown; retry?: () => void }) {
	const message = errorMessage(error);
	const missing = message === 'No data found!';
	return (
		<div className="empty" role="alert">
			<h2>{missing ? 'Nothing here any more' : 'This did not load'}</h2>
			<p>{missing ? 'It was removed, or the address is wrong.' : message}</p>
			{!missing && retry && (
				<button className="btn" onClick={() => retry()}>
					Try again
				</button>
			)}
		</div>
	);
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
	return (
		<div className="empty">
			<h2>{title}</h2>
			{children}
		</div>
	);
}

export function Pagination({
	page,
	total,
	limit,
	onPage,
}: {
	page: number;
	total: number;
	limit: number;
	onPage: (page: number) => void;
}) {
	const pages = Math.ceil(total / limit);
	if (pages < 2) return null;
	return (
		<nav className="pagination" aria-label="Pages">
			<button className="btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>
				Previous
			</button>
			<span>
				Page {page} of {pages}
			</span>
			<button className="btn" disabled={page >= pages} onClick={() => onPage(page + 1)}>
				Next
			</button>
		</nav>
	);
}

/** Label, hint and control tied together for screen readers. */
export function Field({
	label,
	hint,
	children,
}: {
	label: string;
	hint?: string;
	children: (props: { id: string; 'aria-describedby'?: string }) => React.ReactNode;
}) {
	const id = useId();
	return (
		<div className="field">
			<label htmlFor={id}>{label}</label>
			{children({ id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
			{hint && (
				<p className="field__hint" id={`${id}-hint`}>
					{hint}
				</p>
			)}
		</div>
	);
}

/** A figure with its name, for the few numbers a member checks often. */
export function Figures({
	items,
}: {
	items: { name: string; value: string; note?: string; href?: string; icon?: IconName }[];
}) {
	return (
		<dl className="figures">
			{items.map((item) => (
				<div key={item.name}>
					<dt>
						{item.href ? <Link href={item.href}>{item.name}</Link> : item.name}
						{item.icon && <Icon name={item.icon} size={22} />}
					</dt>
					<dd>
						{item.value}
						{item.note && <small>{item.note}</small>}
					</dd>
				</div>
			))}
		</dl>
	);
}
