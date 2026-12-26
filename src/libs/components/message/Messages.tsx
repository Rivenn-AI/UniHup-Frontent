'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GET_CONVERSATIONS } from '@/apollo/queries';
import { useMember } from '@/libs/hooks/useMember';
import { Empty } from '../common/ui';
import { Chat } from './Chat';
import { CONVERSATIONS_INPUT, Conversations } from './Conversations';

export function Messages() {
	const { memberId } = useParams<{ memberId?: string }>();
	const me = useMember();
	const isAllowed = me.memberType === 'STUDENT' || me.memberType === 'TEACHER';
	const { data } = useQuery(GET_CONVERSATIONS, { variables: { input: CONVERSATIONS_INPUT }, skip: !isAllowed });
	if (!isAllowed) return <Empty title="Messages are for teachers and students" />;
	const open = data?.getConversations.list.find((item) => item.memberData._id === memberId);

	return (
		<div className={`page messages${memberId ? ' has-open' : ''}`}>
			<div className="messages__list">
				<h1>Messages</h1>
				<Conversations
					openId={memberId}
					hrefOf={(id) => `/messages/${id}`}
					empty={
						<Empty title="No conversations yet">
							<p>Open a subject and choose a person to write to.</p>
							<Link className="btn" href="/courses">
								See my subjects
							</Link>
						</Empty>
					}
				/>
			</div>
			{memberId && (
				<section className="messages__open">
					<Link className="messages__back" href="/messages">
						All messages
					</Link>
					<h2>{open?.memberData.memberFullName ?? 'Conversation'}</h2>
					<Chat key={memberId} memberId={memberId} />
				</section>
			)}
		</div>
	);
}
