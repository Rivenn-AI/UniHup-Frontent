'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { READ_ALL_NOTIFICATIONS, READ_NOTIFICATION } from '@/apollo/mutations';
import { GET_NOTIFICATIONS, GET_UNREAD_COUNT } from '@/apollo/queries';
import { formatDateTime, notificationPath } from '@/libs/config';
import { useAction } from '@/libs/hooks/useAction';
import { useMember } from '@/libs/hooks/useMember';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 20;

export function Notifications() {
	const isStudent = useMember().memberType === 'STUDENT';
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_NOTIFICATIONS, {
		variables: { input: { page, limit: LIMIT, search: {} } },
	});
	const refetchQueries = [GET_UNREAD_COUNT];
	const [readOne] = useMutation(READ_NOTIFICATION, { refetchQueries });
	const [readAll] = useMutation(READ_ALL_NOTIFICATIONS, { refetchQueries: [GET_UNREAD_COUNT, GET_NOTIFICATIONS] });
	const { busy, run } = useAction();

	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const { list, metaCounter } = data.getMyNotifications;

	return (
		<div className="page page--narrow">
			<div className="row row--between">
				<h1>Notifications</h1>
				{list.some((item) => item.notificationStatus === 'WAIT') && (
					<button className="btn" disabled={busy} onClick={() => void run(() => readAll())}>
						Mark all as read
					</button>
				)}
			</div>
			{list.length === 0 && (
				<Empty title="No notifications yet">
					<p>Changes in your subjects, timetable and grades appear here.</p>
				</Empty>
			)}
			<ul className="notices">
				{list.map((item) => {
					const path = notificationPath(item, isStudent);
					const isNew = item.notificationStatus === 'WAIT';
					const read = () => isNew && void run(() => readOne({ variables: { id: item._id } }));
					return (
						<li key={item._id} className={isNew ? 'is-new' : undefined}>
							<div>
								<h2>
									{path ? (
										<Link href={path} onClick={read}>
											{item.notificationTitle}
										</Link>
									) : (
										item.notificationTitle
									)}
									{isNew && <span className="visually-hidden"> (new)</span>}
								</h2>
								{item.notificationDesc && <p>{item.notificationDesc}</p>}
								<p className="muted">
									{item.courseData && `${item.courseData.courseTitle}, `}
									{formatDateTime(item.createdAt)}
								</p>
							</div>
							{isNew && (
								<button className="link" disabled={busy} onClick={read}>
									Mark as read
								</button>
							)}
						</li>
					);
				})}
			</ul>
			<Pagination page={page} limit={LIMIT} total={metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</div>
	);
}
