'use client';

import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { GET_AUDIT_LOGS } from '@/apollo/queries';
import { ChangeList } from '../common/ChangeList';
import { Failed, Loading, Pagination } from '../common/ui';
import { Gate } from './Gate';

const LIMIT = 30;
const actions = {
	CREATED: 'Added',
	UPDATED: 'Changed',
	REMOVED: 'Removed',
	LOGIN_SUCCESS: 'Signed in',
	LOGIN_FAILED: 'Wrong password',
	LOGIN_LOCKED: 'Locked after wrong passwords',
	LOGOUT_ALL: 'Signed out everywhere',
	PASSWORD_CHANGED: 'Password changed',
	PASSWORD_RESET: 'Password reset',
};

export function History() {
	return (
		<Gate need="VIEW_AUDIT_LOGS">
			<List />
		</Gate>
	);
}

function List() {
	const [filter, setFilter] = useState({ page: 1, auditAction: '' });
	const { data, previousData, error, refetch } = useQuery(GET_AUDIT_LOGS, {
		variables: {
			input: { page: filter.page, limit: LIMIT, search: { auditAction: filter.auditAction || undefined } },
		},
		fetchPolicy: 'cache-and-network',
	});
	const result = (data ?? previousData)?.getAuditLogsByAdmin;
	return (
		<div className="page page--narrow">
			<div className="row row--between">
				<h1>Change history</h1>
				<select
					aria-label="What happened"
					value={filter.auditAction}
					onChange={(event) => setFilter({ page: 1, auditAction: event.target.value })}
				>
					<option value="">Everything</option>
					{Object.entries(actions).map(([value, name]) => (
						<option key={value} value={value}>
							{name}
						</option>
					))}
				</select>
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : (
				<ChangeList list={result.list} />
			)}
			<Pagination
				page={filter.page}
				limit={LIMIT}
				total={result?.metaCounter?.[0]?.total ?? 0}
				onPage={(page) => setFilter({ ...filter, page })}
			/>
		</div>
	);
}
