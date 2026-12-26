'use client';

import type { TypedDocumentNode } from '@apollo/client';
import { useApolloClient, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import type { Page } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm, type FormField, type Values } from '../common/EntityForm';
import type { ListDocument } from '../common/EntitySelect';
import { IconButton } from '../common/Icon';
import { SearchBox } from '../common/SearchBox';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 30;
/** The API gives at most this many at once. */
const SHORT_LIMIT = 100;
const SHORT_ROWS = 4;
type FormDocument = TypedDocumentNode<Record<string, unknown>, { input: Record<string, unknown> }>;

interface Column<Item> {
	label: string;
	show: (item: Item) => React.ReactNode;
}

/** Keeps four rows in sight, with the edge of the fifth one as a sign that the list scrolls. */
const keepShort = (box: HTMLDivElement | null) => {
	const table = box?.querySelector('table');
	if (!box || !table) return;
	const observer = new ResizeObserver(() => {
		const next = table.tBodies[0]?.rows[SHORT_ROWS];
		box.style.maxHeight = next ? `${next.offsetTop + 24}px` : '';
	});
	observer.observe(table);
	return () => observer.disconnect();
};

/** A list with its forms. Every administrator list looks and works the same way. */
export function EntityPage<Item extends { _id: string }>({
	title,
	noun,
	query,
	search,
	filters,
	only,
	isShort,
	isCards,
	columns,
	nameOf,
	fields,
	toValues = (item) => item as unknown as Values,
	toInput = (values) => values,
	create,
	update,
	remove,
	removeNote = 'This cannot be undone.',
	onCreated,
	actions,
	emptyText,
}: {
	title: string;
	/** Lower case, for example "faculty". */
	noun: string;
	query: ListDocument<Item>;
	/** Fixed filters. Leave it out only for a list that cannot be searched. */
	search?: object;
	filters?: React.ReactNode;
	/** Shows this one item of the list. */
	only?: string;
	/** Four rows, the others are reached by scrolling inside the list. */
	isShort?: boolean;
	/** On a phone every row becomes a small card, so its buttons stay in sight. */
	isCards?: boolean;
	columns: Column<Item>[];
	nameOf: (item: Item) => string;
	/** Fields of the form. Without an item it is the form for a new one. */
	fields: (item?: Item) => FormField[];
	toValues?: (item: Item) => Values;
	toInput?: (values: Values) => Record<string, unknown>;
	create?: FormDocument;
	update?: FormDocument;
	remove?: TypedDocumentNode<Record<string, unknown>, { id: string }>;
	removeNote?: string;
	/** Gets the answer of the API, for example a password that is shown once. */
	onCreated?: (result: unknown) => void;
	actions?: (item: Item) => React.ReactNode;
	emptyText?: string;
}) {
	const client = useApolloClient();
	const [at, setAt] = useState({ page: 1, text: '', key: '' });
	const [edited, setEdited] = useState<Item | 'new' | null>(null);
	const { busy, run } = useAction();
	const limit = isShort ? SHORT_LIMIT : LIMIT;
	// A changed filter starts again from the first page.
	const key = JSON.stringify(search);
	if (at.key !== key) setAt({ ...at, page: 1, key });

	const { data, previousData, error, refetch } = useQuery(query, {
		variables: {
			input: {
				page: at.page,
				limit: only === undefined ? limit : SHORT_LIMIT,
				...(search && { search: { ...search, text: at.text || undefined } }),
			},
		},
	});
	const result = Object.values(data ?? previousData ?? {})[0] as Page<Item> | undefined;
	const rows = result?.list.filter((row) => only === undefined || row._id === only) ?? [];
	const hasActions = !!(actions || update || remove);
	// Names of one list are shown in others, so everything on the page is asked again.
	const reload = () => client.refetchQueries({ include: 'active' });

	const save = async (values: Values) => {
		const input = toInput(values);
		if (edited === 'new') {
			const { data: created } = await client.mutate({ mutation: create!, variables: { input } });
			toast(`New ${noun} added`);
			onCreated?.(Object.values(created ?? {})[0]);
		} else {
			await client.mutate({ mutation: update!, variables: { input: { _id: edited!._id, ...input } } });
			toast('Changes saved');
		}
		setEdited(null);
		void reload();
	};
	const drop = async (item: Item) => {
		const sure = await confirmAction({
			title: `Remove ${nameOf(item)}?`,
			body: removeNote,
			action: `Remove ${noun}`,
			danger: true,
		});
		if (!sure) return;
		if (await run(() => client.mutate({ mutation: remove!, variables: { id: item._id } }), 'Removed')) void reload();
	};

	const item = edited && edited !== 'new' ? edited : undefined;
	return (
		<section className="entity">
			<div className="row row--between">
				<h2>{title}</h2>
				{create && (
					<button className="btn btn--primary" onClick={() => setEdited('new')}>
						Add {noun}
					</button>
				)}
			</div>
			{(search || filters) && (
				<div className="row">
					{search && (
						<SearchBox label="Search" onSearch={(text) => setAt((before) => ({ ...before, page: 1, text }))} />
					)}
					{filters}
				</div>
			)}
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : rows.length === 0 ? (
				<Empty title={at.text ? 'Nothing found' : 'Nothing here yet'}>
					{!at.text && emptyText && <p>{emptyText}</p>}
				</Empty>
			) : (
				<div
					className={`scroll${isShort ? ' scroll--short' : ''}${isCards ? ' scroll--cards' : ''}`}
					{...(isShort && { ref: keepShort, tabIndex: 0, role: 'region', 'aria-label': title })}
				>
					<table>
						<thead>
							<tr>
								{columns.map((column) => (
									<th key={column.label}>{column.label}</th>
								))}
								{hasActions && (
									<th>
										<span className="visually-hidden">Actions</span>
									</th>
								)}
							</tr>
						</thead>
						<tbody>
							{rows.map((row) => (
								<tr key={row._id}>
									{columns.map((column) => (
										<td key={column.label}>{column.show(row)}</td>
									))}
									{hasActions && (
										<td className="cell-actions">
											{actions?.(row)}
											{update && (
												<IconButton name="edit" label={`Edit ${nameOf(row)}`} onClick={() => setEdited(row)} />
											)}
											{remove && (
												<IconButton
													name="remove"
													label={`Remove ${nameOf(row)}`}
													disabled={busy}
													onClick={() => void drop(row)}
												/>
											)}
										</td>
									)}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			<Pagination
				page={at.page}
				limit={limit}
				total={only === undefined ? (result?.metaCounter?.[0]?.total ?? 0) : 0}
				onPage={(page) => setAt({ ...at, page })}
			/>
			{edited && (
				<Dialog title={item ? `Edit ${nameOf(item)}` : `Add ${noun}`} onClose={() => setEdited(null)}>
					<EntityForm
						fields={fields(item)}
						values={item && toValues(item)}
						action={item ? 'Save changes' : `Add ${noun}`}
						onSubmit={save}
					/>
				</Dialog>
			)}
		</section>
	);
}
