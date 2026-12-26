'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_CONVERSATIONS } from '@/apollo/queries';
import { formatDateTime } from '@/libs/config';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { Avatar } from '../common/Avatar';
import { Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 30;
export const CONVERSATIONS_INPUT = { page: 1, limit: LIMIT };

/** People I have written with, the latest first. With a course: only the people of that course. */
export function Conversations({
	courseId,
	openId,
	hrefOf,
	empty,
}: {
	courseId?: string;
	openId?: string;
	hrefOf: (memberId: string) => string;
	empty: React.ReactNode;
}) {
	const me = useMember();
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_CONVERSATIONS, {
		variables: { input: { ...CONVERSATIONS_INPUT, page, ...(courseId && { courseId }) } },
		pollInterval: 15_000,
		skipPollAttempt: () => document.hidden,
	});
	const result = data?.getConversations;
	const images = useImages(result?.list.map((item) => item.memberData.memberImage) ?? []);
	if (error && !result) return <Failed error={error} retry={() => void refetch()} />;
	if (!result) return <Loading />;
	if (!result.list.length) return empty;
	return (
		<>
			<ul>
				{result.list.map(({ memberData, lastMessage, unreadCount }) => (
					<li key={memberData._id}>
						<Link href={hrefOf(memberData._id)} aria-current={memberData._id === openId ? 'page' : undefined}>
							<Avatar name={memberData.memberFullName} src={images.get(memberData.memberImage ?? '')} />
							<span>
								<strong>{memberData.memberFullName}</strong>
								<span className="messages__last">
									{lastMessage.senderId === me._id && 'You: '}
									{lastMessage.messageText ?? 'File'}
								</span>
								<small>{formatDateTime(lastMessage.createdAt)}</small>
							</span>
							{unreadCount > 0 && (
								<b className="count">
									{unreadCount}
									<span className="visually-hidden"> unread</span>
								</b>
							)}
						</Link>
					</li>
				))}
			</ul>
			<Pagination page={page} limit={LIMIT} total={result.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</>
	);
}
