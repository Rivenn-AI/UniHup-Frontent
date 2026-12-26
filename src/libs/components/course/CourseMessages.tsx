'use client';

import { useMutation } from '@apollo/client/react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { CREATE_COURSE_MESSAGE } from '@/apollo/mutations';
import { GET_CONVERSATIONS } from '@/apollo/queries';
import { plural } from '@/libs/config';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useParticipant } from '@/libs/hooks/useParticipant';
import { Field } from '../common/ui';
import { Chat } from '../message/Chat';
import { Conversations } from '../message/Conversations';

/** Students talk to the teacher or a chosen classmate; a teacher writes to everyone or to one student. */
export function CourseMessages() {
	const isStudent = useMember().memberType === 'STUDENT';
	const { course } = useCourse();
	const chosenId = useSearchParams().get('with');
	const chosen = useParticipant(course._id, chosenId);
	const root = `/courses/${course._id}`;

	if (chosenId || isStudent) {
		const name = chosenId ? (chosen?.memberFullName ?? 'Conversation') : course.teacherData?.memberFullName;
		return (
			<>
				<h2>{name}</h2>
				<p className="muted">
					{chosenId ? <Link href={`${root}/messages`}>Back</Link> : 'Your teacher. '}
					{!chosenId && (
						<>
							To write to a classmate, choose them in <Link href={`${root}/classmates`}>Classmates</Link>.
						</>
					)}
				</p>
				<Chat
					key={chosenId ?? course.teacherId}
					memberId={chosenId ?? course.teacherId}
					courseId={course.courseStatus === 'ACTIVE' ? course._id : undefined}
				/>
			</>
		);
	}
	return (
		<>
			<h2>Messages</h2>
			<p>
				Write to everyone here, or choose one student in <Link href={`${root}/classmates`}>Students</Link>.
			</p>
			{course.courseStatus === 'ACTIVE' && <MessageToAll />}
			<h3>Conversations in this subject</h3>
			<div className="messages__list">
				<Conversations
					courseId={course._id}
					hrefOf={(id) => `${root}/messages?with=${id}`}
					empty={<p className="muted">Everything you and your students write stays here.</p>}
				/>
			</div>
		</>
	);
}

function MessageToAll() {
	const { course } = useCourse();
	const [text, setText] = useState('');
	const [send] = useMutation(CREATE_COURSE_MESSAGE, { refetchQueries: [GET_CONVERSATIONS] });
	const { busy, run } = useAction();
	const submit = async () => {
		const sure = await confirmAction({
			title: 'Send to every student?',
			body: `${plural(course.courseEnrolled, 'student')} will get it as a personal message. It cannot be taken back.`,
			action: 'Send to everyone',
		});
		if (!sure) return;
		const input = { courseId: course._id, messageText: text.trim() };
		await run(async () => {
			const { data } = await send({ variables: { input } });
			setText('');
			toast(`Sent to ${plural(data?.createCourseMessage ?? 0, 'student')}`);
		});
	};
	return (
		<form
			className="form form--wide"
			onSubmit={(event) => {
				event.preventDefault();
				void submit();
			}}
		>
			<Field label="Message to all students">
				{(props) => (
					<textarea
						{...props}
						rows={5}
						maxLength={5000}
						value={text}
						onChange={(event) => setText(event.target.value)}
					/>
				)}
			</Field>
			<button className="btn btn--primary" disabled={busy || !text.trim() || !course.courseEnrolled}>
				Send to everyone
			</button>
		</form>
	);
}
