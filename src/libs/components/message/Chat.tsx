'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { useEffect, useRef, useState } from 'react';
import { CREATE_MESSAGE, READ_MESSAGES } from '@/apollo/mutations';
import {
	GET_CONVERSATIONS,
	GET_COURSE_COUNTERS,
	GET_MESSAGE_FILE_URL,
	GET_MESSAGES,
	GET_UNREAD_MESSAGES,
} from '@/apollo/queries';
import { formatDateTime } from '@/libs/config';
import { describeFile } from '@/libs/files';
import { useAction } from '@/libs/hooks/useAction';
import { useMember } from '@/libs/hooks/useMember';
import { useOpenFile } from '@/libs/hooks/useOpenFile';
import type { FileSummary, Message } from '@/libs/types';
import { FilePicker } from '../common/FilePicker';
import { Failed, Loading } from '../common/ui';

const STEP = 30;

/** Newer copies win, and the newest message comes first. */
const merge = (old: Message[], fresh: Message[]) =>
	[...new Map([...old, ...fresh].map((item) => [item._id, item])).values()].sort((a, b) => (a._id < b._id ? 1 : -1));

/** One conversation. New messages are asked for every few seconds, only while the tab is visible. */
export function Chat({ memberId, courseId }: { memberId: string; courseId?: string }) {
	const client = useApolloClient();
	const me = useMember();
	const openFile = useOpenFile();
	const end = useRef<HTMLLIElement>(null);
	const [text, setText] = useState('');
	const [files, setFiles] = useState<FileSummary[]>([]);
	const [isUploading, setUploading] = useState(false);
	const { data, error, refetch } = useQuery(GET_MESSAGES, {
		variables: { input: { page: 1, limit: STEP, memberId } },
		pollInterval: 5_000,
		skipPollAttempt: () => document.hidden,
	});
	const [create] = useMutation(CREATE_MESSAGE, { refetchQueries: [GET_CONVERSATIONS] });
	const [readAll] = useMutation(READ_MESSAGES);
	const { busy, run } = useAction();
	const result = data?.getMessages;
	// The newest messages are asked for again and again; everything already seen stays on the page.
	const [seen, setSeen] = useState<{ last?: Message[]; list: Message[] }>({ list: [] });
	if (result && seen.last !== result.list) setSeen({ last: result.list, list: merge(seen.list, result.list) });
	const list = seen.list;
	const total = result?.metaCounter?.[0]?.total ?? 0;
	const newestId = list[0]?._id;
	const hasUnread = list.some((item) => item.senderId === memberId && !item.readAt);

	useEffect(() => {
		end.current?.scrollIntoView({ block: 'nearest' });
	}, [newestId]);
	useEffect(() => {
		if (!hasUnread) return;
		readAll({ variables: { memberId } })
			.then(() =>
				client.refetchQueries({
					include: 'active',
					onQueryUpdated: (query) =>
						[GET_CONVERSATIONS, GET_UNREAD_MESSAGES, GET_COURSE_COUNTERS, GET_MESSAGES].some(
							(document) => document === query.options.query,
						),
				}),
			)
			.catch(() => {}); // stays unread and is tried again with the next message
	}, [client, hasUnread, memberId, readAll, newestId]);

	// New messages only push old ones to later pages, so counting what is shown never skips one.
	const showEarlier = () =>
		run(async () => {
			const input = { page: Math.floor(list.length / STEP) + 1, limit: STEP, memberId };
			const answer = await client.query({ query: GET_MESSAGES, variables: { input }, fetchPolicy: 'no-cache' });
			const earlier = answer.data?.getMessages.list ?? [];
			setSeen((before) => ({ ...before, list: merge(earlier, before.list) }));
		});
	const send = async () => {
		const input = {
			recipientId: memberId,
			courseId,
			messageText: text.trim() || undefined,
			fileIds: files.map((file) => file.fileId),
		};
		if (!(await run(() => create({ variables: { input } })))) return;
		setText('');
		setFiles([]);
		await refetch().catch(() => {});
	};

	if (error && !result) return <Failed error={error} retry={() => void refetch()} />;
	if (!result) return <Loading />;
	return (
		<div className="chat">
			{total > list.length && (
				<button className="link" disabled={busy} onClick={() => void showEarlier()}>
					Show earlier messages
				</button>
			)}
			<ol className="chat__list" aria-live="polite">
				{list.length === 0 && <li className="muted">No messages yet. Write the first one.</li>}
				{[...list].reverse().map((item) => (
					<li key={item._id} className={item.senderId === me._id ? 'is-mine' : undefined}>
						{item.messageText && <p className="prose">{item.messageText}</p>}
						{item.messageFiles.map((file) => (
							<button
								key={file.fileId}
								className="link"
								onClick={() =>
									void openFile(async () => {
										const answer = await client.query({
											query: GET_MESSAGE_FILE_URL,
											variables: { input: { messageId: item._id, fileId: file.fileId } },
											fetchPolicy: 'no-cache',
										});
										return answer.data?.getMessageFileUrl.url;
									})
								}
							>
								Download {describeFile(file)}
							</button>
						))}
						<small>
							{item.senderId === me._id && 'You, '}
							{formatDateTime(item.createdAt)}
							{!courseId && item.courseData && `, ${item.courseData.courseTitle}`}
							{item.senderId === me._id && item.readAt && ', read'}
						</small>
					</li>
				))}
				<li ref={end} aria-hidden="true" />
			</ol>
			<form
				className="chat__form"
				onSubmit={(event) => {
					event.preventDefault();
					void send();
				}}
			>
				<textarea
					aria-label="Message"
					placeholder="Write a message"
					rows={3}
					maxLength={5000}
					value={text}
					onChange={(event) => setText(event.target.value)}
				/>
				<FilePicker
					group="MESSAGE"
					label="Attach a file"
					max={5}
					files={files}
					onChange={setFiles}
					onBusy={setUploading}
				/>
				<button className="btn btn--primary" disabled={busy || isUploading || (!text.trim() && !files.length)}>
					Send message
				</button>
			</form>
		</div>
	);
}
