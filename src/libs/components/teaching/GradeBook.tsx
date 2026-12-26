'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { PUBLISH_GRADES, UPDATE_EXAM_SCORE, UPDATE_GRADE_BY_ADMIN } from '@/apollo/mutations';
import { GET_COURSE, GET_COURSE_GRADES, GET_MY_COURSES } from '@/apollo/queries';
import { formatDateTime } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { StudentGrade } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm } from '../common/EntityForm';
import { Empty, Failed, Loading } from '../common/ui';

const show = (score: number | null) => (score == null ? '' : Math.round(score * 10) / 10);

/** Scores are out of 100 and weighed by the grading shares of the subject. */
export function GradeBook() {
	const { course } = useCourse();
	const isTeacher = useMember().memberType === 'TEACHER';
	const [corrected, setCorrected] = useState<StudentGrade | null>(null);
	const [correct] = useMutation(UPDATE_GRADE_BY_ADMIN, { refetchQueries: [GET_COURSE_GRADES] });
	const now = useNow();
	const { data, error, refetch } = useQuery(GET_COURSE_GRADES, { variables: { courseId: course._id } });
	const [publish] = useMutation(PUBLISH_GRADES, {
		refetchQueries: [GET_COURSE, GET_COURSE_GRADES, GET_MY_COURSES],
	});
	const { busy, run } = useAction();
	const grades = data?.getCourseGrades;
	const { courseGrading: weights } = course;
	const isActive = course.courseStatus === 'ACTIVE';
	const registrationEnd = course.semesterData?.registrationEndAt;
	const isEarly = !!registrationEnd && now < new Date(registrationEnd).getTime();

	const close = async () => {
		const sure = await confirmAction({
			title: 'Publish the final grades?',
			body: 'The subject is closed: students see their grades, and only an administrator can correct them later.',
			action: 'Publish grades',
		});
		if (sure) await run(() => publish({ variables: { courseId: course._id } }), 'Grades published');
	};

	return (
		<>
			<div className="row row--between">
				<h2>Grades</h2>
				{isTeacher && isActive && !!grades?.length && (
					<button className="btn btn--primary" disabled={busy || isEarly} onClick={() => void close()}>
						Publish grades
					</button>
				)}
			</div>
			{isTeacher && isActive && isEarly && (
				<p>Grades can be published after registration ends, {formatDateTime(registrationEnd)}.</p>
			)}
			{error && !grades ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !grades ? (
				<Loading />
			) : grades.length === 0 ? (
				<Empty title="No students to grade" />
			) : (
				<div className="scroll">
					<table>
						<thead>
							<tr>
								<th>Student</th>
								<th>Assignments, {weights.assignment}%</th>
								<th>Tests, {weights.test}%</th>
								<th>Attendance, {weights.attendance}%</th>
								<th>Exam, {weights.exam}%</th>
								<th>Total</th>
							</tr>
						</thead>
						<tbody>
							{grades.map((item) => (
								<tr key={item.memberId}>
									<td>
										{item.memberData?.memberFullName}
										<small>{item.memberData?.memberNo}</small>
									</td>
									<td>{show(item.assignmentScore)}</td>
									<td>{show(item.testScore)}</td>
									<td>{show(item.attendanceScore)}</td>
									<td>
										{isTeacher && isActive && weights.exam > 0 ? <ExamScore grade={item} /> : show(item.examScore)}
									</td>
									<td>
										{show(item.totalScore)}
										{item.gradeLetter && <small>{item.gradeLetter}</small>}
										{!isTeacher && item.gradeStatus === 'PUBLISHED' && (
											<button
												className="link"
												onClick={() => setCorrected(item)}
												aria-label={`Correct the grade of ${item.memberData?.memberFullName}`}
											>
												Correct
											</button>
										)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			{corrected && (
				<Dialog title={`Correct ${corrected.memberData?.memberFullName}`} onClose={() => setCorrected(null)}>
					<EntityForm
						fields={[
							{ name: 'totalScore', label: 'Total score', type: 'number', min: 0, max: 100, step: 0.01 },
							{ name: 'reason', label: 'Reason', hint: 'It stays in the change history', maxLength: 500 },
						]}
						values={{ totalScore: corrected.totalScore }}
						action="Correct grade"
						onSubmit={async (values) => {
							const { courseId, memberId } = corrected;
							await correct({ variables: { input: { courseId, memberId, ...values } } });
							toast('Grade corrected');
							setCorrected(null);
						}}
					/>
				</Dialog>
			)}
		</>
	);
}

/** Saves when the field is left or Enter is pressed. */
function ExamScore({ grade }: { grade: StudentGrade }) {
	const [update] = useMutation(UPDATE_EXAM_SCORE, { refetchQueries: [GET_COURSE_GRADES] });
	const [isSaving, setSaving] = useState(false);
	const save = async (input: HTMLInputElement) => {
		if (input.value === '' || Number(input.value) === grade.examScore) return;
		if (!input.reportValidity()) return;
		setSaving(true);
		try {
			const examScore = Number(input.value);
			await update({ variables: { input: { courseId: grade.courseId, memberId: grade.memberId, examScore } } });
		} catch (error) {
			toast(errorMessage(error), 'error');
			input.value = String(grade.examScore ?? '');
		} finally {
			setSaving(false);
		}
	};
	return (
		<input
			className="cell-input"
			type="number"
			min={0}
			max={100}
			step={0.01}
			aria-label={`Exam score of ${grade.memberData?.memberFullName}`}
			aria-busy={isSaving}
			defaultValue={grade.examScore ?? ''}
			onBlur={(event) => void save(event.currentTarget)}
			onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
		/>
	);
}
