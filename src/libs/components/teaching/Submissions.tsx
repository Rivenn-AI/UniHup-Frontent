'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { GRADE_SUBMISSION } from '@/apollo/mutations';
import { GET_NEW_SUBMISSION_COUNT, GET_NEW_SUBMISSIONS, GET_SUBMISSIONS } from '@/apollo/queries';
import { formatDateTime, plural, submissionStatusNames } from '@/libs/config';
import { toast } from '@/libs/feedback';
import { useCourse } from '@/libs/hooks/useCourse';
import type { Assignment, Submission, SubmissionStatus } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm } from '../common/EntityForm';
import { Failed, Loading, Pagination } from '../common/ui';
import { SubmittedWork } from '../learning/MySubmission';

const LIMIT = 50;

export function Submissions({ assignment }: { assignment: Assignment }) {
	const { course } = useCourse();
	const [filter, setFilter] = useState<{ page: number; submissionStatus?: SubmissionStatus }>({ page: 1 });
	const [open, setOpen] = useState<Submission | null>(null);
	const { data, error, refetch } = useQuery(GET_SUBMISSIONS, {
		variables: {
			input: {
				page: filter.page,
				limit: LIMIT,
				search: { assignmentId: assignment._id, submissionStatus: filter.submissionStatus },
			},
		},
	});
	const result = data?.getSubmissions;
	const total = result?.metaCounter?.[0]?.total ?? 0;

	return (
		<section>
			<div className="row row--between">
				<h2>Submissions</h2>
				<select
					aria-label="State"
					value={filter.submissionStatus ?? ''}
					onChange={(event) =>
						setFilter({ page: 1, submissionStatus: (event.target.value || undefined) as SubmissionStatus })
					}
				>
					<option value="">All students</option>
					{Object.entries(submissionStatusNames).map(([value, name]) => (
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
				<>
					<p className="muted">{plural(total, 'student')}</p>
					<div className="scroll">
						<table>
							<thead>
								<tr>
									<th>Student</th>
									<th>State</th>
									<th>Score</th>
									<th>
										<span className="visually-hidden">Work</span>
									</th>
								</tr>
							</thead>
							<tbody>
								{result.list.map((item) => (
									<tr key={item.memberId}>
										<td>
											{item.memberData?.memberFullName}
											<small>{item.memberData?.memberNo}</small>
										</td>
										<td>
											{submissionStatusNames[item.submissionStatus]}
											{item.submittedAt && <small>{formatDateTime(item.submittedAt)}</small>}
										</td>
										<td>{item.submissionScore ?? ''}</td>
										<td>
											{item._id && item.submittedAt && (
												<button className="link" onClick={() => setOpen(item)}>
													Open work
												</button>
											)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</>
			)}
			<Pagination page={filter.page} limit={LIMIT} total={total} onPage={(page) => setFilter({ ...filter, page })} />
			{open && (
				<WorkDialog
					submission={open}
					maxScore={assignment.assignmentMaxScore}
					canGrade={course.courseStatus === 'ACTIVE'}
					onClose={() => setOpen(null)}
				/>
			)}
		</section>
	);
}

/** The work of one student, and the grade for it. */
export function WorkDialog({
	submission,
	maxScore,
	canGrade,
	onClose,
}: {
	submission: Submission;
	maxScore: number;
	canGrade: boolean;
	onClose: () => void;
}) {
	const [grade] = useMutation(GRADE_SUBMISSION, {
		refetchQueries: [GET_SUBMISSIONS, GET_NEW_SUBMISSIONS, GET_NEW_SUBMISSION_COUNT],
	});
	return (
		<Dialog title={submission.memberData?.memberFullName ?? 'Work'} isWide onClose={onClose}>
			<SubmittedWork submission={submission} />
			{canGrade && (
				<EntityForm
					fields={[
						{
							name: 'submissionScore',
							label: `Score of ${maxScore}`,
							type: 'number',
							min: 0,
							max: maxScore,
							step: 0.01,
							isOptional: true,
						},
						{ name: 'submissionFeedback', label: 'Feedback', type: 'textarea', maxLength: 5000, isOptional: true },
					]}
					values={{ submissionScore: submission.submissionScore, submissionFeedback: submission.submissionFeedback }}
					action="Save grade"
					onSubmit={async (values) => {
						if (values.submissionScore === undefined && !values.submissionFeedback) {
							throw new Error('Enter a score or write feedback.');
						}
						await grade({ variables: { input: { _id: submission._id!, ...values } } });
						toast('Grade saved');
						onClose();
					}}
				/>
			)}
		</Dialog>
	);
}
