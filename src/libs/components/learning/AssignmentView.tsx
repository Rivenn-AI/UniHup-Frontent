'use client';

import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { REMOVE_ASSIGNMENT } from '@/apollo/mutations';
import { GET_ASSIGNMENT, GET_ASSIGNMENT_FILE_URL, GET_COURSE_COUNTERS } from '@/apollo/queries';
import { formatDateTime, submissionTypeNames } from '@/libs/config';
import { confirmAction } from '@/libs/feedback';
import { describeFile } from '@/libs/files';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useOpenFile } from '@/libs/hooks/useOpenFile';
import { Failed, Loading } from '../common/ui';
import { Submissions } from '../teaching/Submissions';
import { AssignmentDialog } from './Assignments';
import { MySubmission } from './MySubmission';

export function AssignmentView() {
	const { assignmentId } = useParams<{ assignmentId: string }>();
	const client = useApolloClient();
	const router = useRouter();
	const isStudent = useMember().memberType === 'STUDENT';
	const { course } = useCourse();
	const openFile = useOpenFile();
	const { busy, run } = useAction();
	const [isEditing, setEditing] = useState(false);
	const [removeAssignment] = useMutation(REMOVE_ASSIGNMENT);
	const { data, error, refetch } = useQuery(GET_ASSIGNMENT, { variables: { id: assignmentId } });
	const item = data?.getAssignment;
	const isLoaded = !!item;
	const list = `/courses/${course._id}/assignments`;

	useEffect(() => {
		if (isLoaded && isStudent) void client.refetchQueries({ include: [GET_COURSE_COUNTERS] });
	}, [client, isLoaded, isStudent]);

	if (error && !item) return <Failed error={error} retry={() => void refetch()} />;
	if (!item) return <Loading />;

	const remove = async () => {
		const sure = await confirmAction({
			title: 'Remove this assignment?',
			body: 'It disappears for all students. An assignment that already has submissions cannot be removed.',
			action: 'Remove assignment',
			danger: true,
		});
		if (!sure) return;
		const done = await run(() => removeAssignment({ variables: { id: item._id } }), 'Assignment removed');
		if (!done) return;
		client.cache.evict({ id: 'ROOT_QUERY', fieldName: 'getAssignments' });
		router.replace(list);
	};

	return (
		<>
			<p>
				<Link href={list}>Assignments</Link>
			</p>
			<div className="row row--between">
				<h2>{item.assignmentTitle}</h2>
				{!isStudent && course.courseStatus === 'ACTIVE' && (
					<div className="row">
						<button className="btn" onClick={() => setEditing(true)}>
							Edit
						</button>
						<button className="btn" disabled={busy} onClick={() => void remove()}>
							Remove
						</button>
					</div>
				)}
			</div>
			<p>
				Due {formatDateTime(item.assignmentDeadlineAt)}. Highest score {item.assignmentMaxScore}.{' '}
				{item.assignmentLateAllowed ? 'Late work is accepted.' : 'Late work is not accepted.'}
			</p>
			<p className="prose">{item.assignmentDesc}</p>
			{item.assignmentRequirements && (
				<section>
					<h3>Requirements</h3>
					<p className="prose">{item.assignmentRequirements}</p>
				</section>
			)}
			<p className="muted">
				Accepted: {item.assignmentTypes.map((type) => submissionTypeNames[type].toLowerCase()).join(', ')}
			</p>
			{item.assignmentFiles.length > 0 && (
				<ul className="files">
					{item.assignmentFiles.map((file) => (
						<li key={file.fileId}>
							<button
								className="link"
								onClick={() =>
									void openFile(async () => {
										const result = await client.query({
											query: GET_ASSIGNMENT_FILE_URL,
											variables: { input: { assignmentId: item._id, fileId: file.fileId } },
											fetchPolicy: 'no-cache',
										});
										return result.data?.getAssignmentFileUrl.url;
									})
								}
							>
								Download {describeFile(file)}
							</button>
						</li>
					))}
				</ul>
			)}
			{isStudent ? <MySubmission assignment={item} /> : <Submissions assignment={item} />}
			{isEditing && <AssignmentDialog courseId={course._id} assignment={item} onClose={() => setEditing(false)} />}
		</>
	);
}
