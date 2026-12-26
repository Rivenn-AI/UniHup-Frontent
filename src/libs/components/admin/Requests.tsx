'use client';

import { useApolloClient, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { UPDATE_CONTACT } from '@/apollo/mutations';
import { GET_CONTACTS } from '@/apollo/queries';
import { formatDateTime } from '@/libs/config';
import { useAction } from '@/libs/hooks/useAction';
import type { Contact, ContactStatus } from '@/libs/types';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { Gate } from './Gate';

const LIMIT = 20;
const names: Record<ContactStatus, string> = { NEW: 'New', ANSWERED: 'Answered', CLOSED: 'Closed' };
const statuses = Object.keys(names) as ContactStatus[];

const mailLink = ({ contactEmail, contactName }: Contact) => {
	const address = encodeURIComponent(contactEmail).replace('%40', '@');
	const subject = encodeURIComponent('Your request to Nexora');
	return `mailto:${address}?subject=${subject}&body=${encodeURIComponent(`Hello ${contactName},\n\n`)}`;
};

export function Requests() {
	return (
		<Gate need="PLATFORM">
			<div className="page page--narrow">
				<h1>Requests</h1>
				<RequestList />
			</div>
		</Gate>
	);
}

function RequestList() {
	const client = useApolloClient();
	const { busy, run } = useAction();
	const [status, setStatus] = useState<ContactStatus>('NEW');
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_CONTACTS, {
		variables: { input: { page, limit: LIMIT, search: { contactStatus: status } } },
	});
	const result = data?.getContactsByAdmin;

	const move = async (item: Contact, contactStatus: ContactStatus) => {
		const input = { _id: item._id, contactStatus };
		const isDone = await run(
			() => client.mutate({ mutation: UPDATE_CONTACT, variables: { input } }),
			`Moved to ${names[contactStatus]}`,
		);
		if (!isDone) return;
		if (result?.list.length === 1 && page > 1) setPage(page - 1);
		void client.refetchQueries({ include: 'active' });
	};

	return (
		<>
			<div className="tabs" role="group" aria-label="Which requests to show">
				{statuses.map((value) => (
					<button
						key={value}
						className={`btn${status === value ? ' btn--on' : ''}`}
						aria-pressed={status === value}
						onClick={() => {
							setStatus(value);
							setPage(1);
						}}
					>
						{names[value]}
					</button>
				))}
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : !result.list.length ? (
				<Empty title={status === 'NEW' ? 'No new requests' : 'Nothing here yet'}>
					{status === 'NEW' && <p>Messages from the contact form of the first page arrive here.</p>}
				</Empty>
			) : (
				<ul className="requests">
					{result.list.map((item) => (
						<li key={item._id}>
							<div className="row row--between">
								<h2>{item.contactUniversity}</h2>
								<time className="muted" dateTime={item.createdAt}>
									{formatDateTime(item.createdAt)}
								</time>
							</div>
							<p>
								{item.contactName}, {item.contactEmail}
								{item.contactPhone && `, ${item.contactPhone}`}
							</p>
							<p className="requests__text">{item.contactMessage}</p>
							<div className="row">
								<a className="btn btn--primary" href={mailLink(item)}>
									Reply by email
								</a>
								{statuses
									.filter((value) => value !== item.contactStatus)
									.map((value) => (
										<button key={value} className="btn" disabled={busy} onClick={() => void move(item, value)}>
											Move to {names[value]}
										</button>
									))}
							</div>
						</li>
					))}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</>
	);
}
