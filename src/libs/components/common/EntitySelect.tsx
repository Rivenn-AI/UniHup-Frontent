'use client';

import type { TypedDocumentNode } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import type { Page, PageInput } from '@/libs/types';

const LIMIT = 100;
/** Any list of the API: one page, found by text. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type ListDocument<Item> = TypedDocumentNode<Record<string, Page<Item>>, any>;
interface Row {
	_id: string;
}

const useOptions = <Item extends Row>(query: ListDocument<Item>, search: object | undefined, text: string) => {
	const input: PageInput & { search?: object } = { page: 1, limit: LIMIT };
	if (search) input.search = { ...search, text: text || undefined };
	const { data, previousData } = useQuery(query, { variables: { input } });
	const page = Object.values(data ?? previousData ?? {})[0] as Page<Item> | undefined;
	return { list: page?.list ?? [], total: page?.metaCounter?.[0]?.total ?? 0, isLoaded: !!page };
};

export interface EntitySource<Item extends Row> {
	query: ListDocument<Item>;
	/** Fixed filters. Leave it out only for a list that cannot be searched. */
	search?: object;
	show: (item: Item) => string;
}

/** A select with options from the API. A search field appears when they do not fit on one page. */
export function EntitySelect<Item extends Row>({
	source,
	currentLabel,
	extra,
	id,
	name,
	defaultValue = '',
	required,
}: {
	source: EntitySource<Item>;
	/** Name of the saved choice, in case it is not on the first page. */
	currentLabel?: string;
	/** A second value taken from the chosen item, sent together with it. */
	extra?: { name: string; value: (item: Item) => string };
	id?: string;
	name: string;
	defaultValue?: string;
	required?: boolean;
}) {
	const [text, setText] = useState('');
	const [chosen, setChosen] = useState({ value: defaultValue, label: currentLabel ?? 'Current choice', extra: '' });
	const { list, total, isLoaded } = useOptions(source.query, source.search, text);
	const found = list.find((item) => item._id === chosen.value);
	const canSearch = !!source.search && (total > LIMIT || !!text);
	return (
		<>
			{canSearch && (
				<input
					type="search"
					aria-label="Search the options"
					placeholder="Type to search"
					value={text}
					onChange={(event) => setText(event.target.value)}
				/>
			)}
			<select
				id={id}
				name={name}
				required={required}
				value={chosen.value}
				onChange={(event) => {
					const item = list.find((option) => option._id === event.target.value);
					setChosen({
						value: event.target.value,
						label: item ? source.show(item) : '',
						extra: item && extra ? extra.value(item) : '',
					});
				}}
			>
				<option value="">{isLoaded ? 'Choose' : 'Loading'}</option>
				{chosen.value && !found && <option value={chosen.value}>{chosen.label}</option>}
				{list.map((item) => (
					<option key={item._id} value={item._id}>
						{source.show(item)}
					</option>
				))}
			</select>
			{extra && chosen.extra && <input type="hidden" name={extra.name} value={chosen.extra} />}
		</>
	);
}

/** Several items. Each choice becomes a hidden value with the same name. */
export function EntityMultiSelect<Item extends Row>({
	source,
	name,
	defaultItems,
	id,
}: {
	source: EntitySource<Item>;
	name: string;
	defaultItems: { _id: string; label: string }[];
	id?: string;
}) {
	const [items, setItems] = useState(defaultItems);
	const [text, setText] = useState('');
	const { list, total } = useOptions(source.query, source.search, text);
	return (
		<div className="picker">
			{items.length > 0 && (
				<ul>
					{items.map((item) => (
						<li key={item._id}>
							<input type="hidden" name={name} value={item._id} />
							<span>{item.label}</span>
							<button
								type="button"
								className="link"
								aria-label={`Remove ${item.label}`}
								onClick={() => setItems(items.filter((other) => other._id !== item._id))}
							>
								Remove
							</button>
						</li>
					))}
				</ul>
			)}
			{(total > LIMIT || text) && (
				<input
					type="search"
					aria-label="Search the options"
					placeholder="Type to search"
					value={text}
					onChange={(event) => setText(event.target.value)}
				/>
			)}
			<select
				id={id}
				value=""
				onChange={(event) => {
					const item = list.find((option) => option._id === event.target.value);
					if (item) setItems([...items, { _id: item._id, label: source.show(item) }]);
				}}
			>
				<option value="">Add</option>
				{list
					.filter((item) => !items.some((other) => other._id === item._id))
					.map((item) => (
						<option key={item._id} value={item._id}>
							{source.show(item)}
						</option>
					))}
			</select>
		</div>
	);
}
