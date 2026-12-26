'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { CREATE_ASSIGNMENT, UPDATE_ASSIGNMENT } from '@/apollo/mutations';
import { GET_ASSIGNMENT, GET_ASSIGNMENTS } from '@/apollo/queries';
import { formatDateTime, plural, submissionStatusNames, submissionTypeNames } from '@/libs/config';
import { toast } from '@/libs/feedback';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { Assignment, Course, FileSummary } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm, type FormField } from '../common/EntityForm';
import { FilePicker } from '../common/FilePicker';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 20;

export function Assignments() {
	const isTeacher = useMember().memberType === 'TEACHER';
	const { course } = useCourse();
	const now = useNow();
	const [page, setPage] = useState(1);
	const [isAdding, setAdding] = useState(false);
	const { data, error, refetch } = useQuery(GET_ASSIGNMENTS, {
		variables: { input: { page, limit: LIMIT, courseId: course._id } },
	});
	const result = data?.getAssignments;

	return (
		<>
			<div className="row row--between">
				<h2>Assignments</h2>
				{isTeacher && course.courseStatus === 'ACTIVE' && (
					<button className="btn btn--primary" onClick={() => setAdding(true)}>
						Add assignment
					</button>
				)}
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<Empty title="No assignments yet" />
			) : (
				<ul className="items">
					{result.list.map((item) => {
						const isPast = new Date(item.assignmentDeadlineAt).getTime() < now;
						return (
							<li key={item._id} className={!isTeacher && !item.isViewed ? 'is-new' : undefined}>
								<div>
									<h3>
										<Link href={`/courses/${course._id}/assignments/${item._id}`}>{item.assignmentTitle}</Link>
										{!isTeacher && !item.isViewed && <span className="visually-hidden"> (new)</span>}
									</h3>
									<p className="muted">
										{isPast ? 'Was due' : 'Due'} {formatDateTime(item.assignmentDeadlineAt)}
									</p>
								</div>
								<p>
									{isTeacher
										? plural(item.assignmentSubmissions, 'submission')
										: submissionStatusNames[item.mySubmissionStatus ?? 'NOT_STARTED']}
									{item.mySubmissionScore != null && `, ${item.mySubmissionScore} of ${item.assignmentMaxScore}`}
								</p>
							</li>
						);
					})}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
			{isAdding && <AssignmentDialog courseId={course._id} onClose={() => setAdding(false)} />}
		</>
	);
}

export function AssignmentDialog({
	courseId,
	assignment,
	onClose,
}: {
	courseId: string;
	assignment?: Assignment;
	onClose: () => void;
}) {
	return (
		<Dialog title={assignment ? 'Edit assignment' : 'Add assignment'} onClose={onClose}>
			<AssignmentForm courseId={courseId} assignment={assignment} onDone={onClose} />
		</Dialog>
	);
}

/**
 * The accepted kinds of answers and the files are fixed once students can see the assignment.
 * Outside a subject the teacher first chooses one of `courses`.
 */
export function AssignmentForm({
	courseId,
	courses,
	assignment,
	onDone,
}: {
	courseId?: string;
	courses?: Course[];
	assignment?: Assignment;
	onDone: (courseId: string, assignmentId: string) => void;
}) {
	const refetchQueries = [GET_ASSIGNMENTS, GET_ASSIGNMENT];
	const [create] = useMutation(CREATE_ASSIGNMENT, { refetchQueries });
	const [update] = useMutation(UPDATE_ASSIGNMENT, { refetchQueries });
	const [files, setFiles] = useState<FileSummary[]>([]);
	const [isUploading, setUploading] = useState(false);
	const fields: FormField[] = [
		...(courses
			? [
					{
						name: 'courseId',
						label: 'Subject',
						type: 'select' as const,
						options: courses.map((course) => ({
							value: course._id,
							label: `${course.courseTitle}, section ${course.courseSection}`,
						})),
					},
				]
			: []),
		{ name: 'assignmentTitle', label: 'Title', maxLength: 200 },
		{ name: 'assignmentDesc', label: 'What to do', type: 'textarea', maxLength: 10000 },
		{ name: 'assignmentRequirements', label: 'Requirements', type: 'textarea', maxLength: 5000, isOptional: true },
		...(assignment
			? []
			: [
					{
						name: 'assignmentTypes',
						label: 'Accepted answers',
						type: 'checks' as const,
						options: Object.entries(submissionTypeNames).map(([value, label]) => ({ value, label })),
					},
				]),
		{ name: 'assignmentDeadlineAt', label: 'Deadline', type: 'datetime' },
		{ name: 'assignmentMaxScore', label: 'Highest score', type: 'number', min: 1, max: 1000 },
		{ name: 'assignmentLateAllowed', label: 'Accept late work', type: 'check' },
		{ name: 'assignmentReplaceAllowed', label: 'Let students replace their work before the deadline', type: 'check' },
	];
	const values = assignment
		? { ...assignment, assignmentFiles: undefined }
		: {
				courseId: courses?.length === 1 ? courses[0]._id : undefined,
				assignmentTypes: ['PDF'],
				assignmentMaxScore: 100,
				assignmentReplaceAllowed: true,
			};

	return (
		<EntityForm
			fields={fields}
			values={values}
			action={assignment ? 'Save changes' : 'Add assignment'}
			isBlocked={isUploading}
			onSubmit={async (input) => {
				if (assignment) {
					// An unchanged deadline is not sent: the API would announce it as a new one.
					const isSame =
						Math.floor(new Date(String(input.assignmentDeadlineAt)).getTime() / 60_000) ===
						Math.floor(new Date(assignment.assignmentDeadlineAt).getTime() / 60_000);
					if (isSame) delete input.assignmentDeadlineAt;
					await update({ variables: { input: { _id: assignment._id, ...input } } });
					toast('Changes saved');
					onDone(assignment.courseId, assignment._id);
				} else {
					if (!(input.assignmentTypes as string[]).length) throw new Error('Choose at least one kind of answer.');
					const fileIds = files.map((file) => file.fileId);
					const result = await create({ variables: { input: { courseId, ...input, fileIds } } });
					toast('Assignment added');
					onDone(String(input.courseId ?? courseId), result.data!.createAssignment._id);
				}
			}}
		>
			{!assignment && (
				<FilePicker group="ASSIGNMENT" label="Attach files" files={files} onChange={setFiles} onBusy={setUploading} />
			)}
		</EntityForm>
	);
}
