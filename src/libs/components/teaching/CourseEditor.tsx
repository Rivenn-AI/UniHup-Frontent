'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { UPDATE_COURSE } from '@/apollo/mutations';
import { GET_COURSE, GET_COURSE_HISTORY } from '@/apollo/queries';
import { languageNames } from '@/libs/config';
import { toast } from '@/libs/feedback';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import type { CourseLanguage } from '@/libs/types';
import { ChangeList } from '../common/ChangeList';
import { EntityForm, type FormField } from '../common/EntityForm';
import { Empty, Failed, Field, Loading, Pagination } from '../common/ui';

const LIMIT = 10;
const lines = (value: unknown) =>
	String(value ?? '')
		.split('\n')
		.flatMap((line) => line.trim() || []);

/** "1. Topic: details", one week on each line. */
const readPlan = (text: string) =>
	lines(text).map((line, index) => {
		const [, number, rest] = /^(?:(\d{1,2})[.)]\s*)?(.*)$/.exec(line)!;
		const at = rest.indexOf(': ');
		const topic = at > 0 ? rest.slice(0, at) : rest;
		const desc = at > 0 ? rest.slice(at + 2).trim() : '';
		return { week: Number(number ?? index + 1), topic: topic.trim(), ...(desc && { desc }) };
	});

export function CourseEditor() {
	const router = useRouter();
	const isTeacher = useMember().memberType === 'TEACHER';
	const { course } = useCourse();
	const [update] = useMutation(UPDATE_COURSE, { refetchQueries: [GET_COURSE], awaitRefetchQueries: true });
	const { courseGrading: grading, courseSyllabus: syllabus } = course;
	const [shares, setShares] = useState({
		assignment: grading.assignment,
		test: grading.test,
		attendance: grading.attendance,
		exam: grading.exam,
	});
	const total = Object.values(shares).reduce((sum, value) => sum + value, 0);
	if (!isTeacher || course.courseStatus !== 'ACTIVE') return <Empty title="This subject cannot be edited" />;

	const long = { type: 'textarea' as const, maxLength: 5000, isOptional: true };
	const fields: FormField[] = [
		{ name: 'courseTitle', label: 'Title', minLength: 2, maxLength: 150 },
		{ name: 'courseDesc', label: 'Short description', ...long },
		{
			name: 'courseLanguage',
			label: 'Language of teaching',
			type: 'select',
			options: Object.entries(languageNames).map(([value, label]) => ({ value, label })),
		},
		{ name: 'introduction', label: 'Introduction', ...long },
		{ name: 'objectives', label: 'What students will learn', hint: 'One on each line', ...long, canClear: true },
		{
			name: 'weeklyPlan',
			label: 'Plan by week',
			hint: 'One week on each line, for example: 3. Hash tables: collisions and resizing',
			type: 'textarea',
			isOptional: true,
			canClear: true,
		},
		{ name: 'tools', label: 'Tools and software', hint: 'One on each line', ...long, canClear: true },
		{ name: 'textbooks', label: 'Textbooks', hint: 'One on each line', ...long, canClear: true },
		{ name: 'assessmentCriteria', label: 'Assessment criteria', ...long },
		{ name: 'examInfo', label: 'Exam', ...long },
		{ name: 'policies', label: 'Rules of the subject', ...long },
	];
	const values = {
		courseTitle: course.courseTitle,
		courseDesc: course.courseDesc,
		courseLanguage: course.courseLanguage,
		introduction: syllabus?.introduction,
		objectives: syllabus?.objectives?.join('\n'),
		weeklyPlan: syllabus?.weeklyPlan
			?.map((item) => `${item.week}. ${item.topic}${item.desc ? `: ${item.desc}` : ''}`)
			.join('\n'),
		tools: syllabus?.tools?.join('\n'),
		textbooks: syllabus?.textbooks?.join('\n'),
		assessmentCriteria: syllabus?.assessmentCriteria,
		examInfo: syllabus?.examInfo,
		policies: syllabus?.policies,
	};

	return (
		<>
			<p>
				<Link href={`/courses/${course._id}`}>About the subject</Link>
			</p>
			<h2>Edit the subject</h2>
			<div className="form-host">
				<EntityForm
					fields={fields}
					values={values}
					action="Save changes"
					isBlocked={total !== 100}
					onSubmit={async (input) => {
						const text = (name: string) => (input[name] === undefined ? undefined : String(input[name]));
						await update({
							variables: {
								input: {
									_id: course._id,
									courseTitle: text('courseTitle'),
									courseDesc: text('courseDesc'),
									courseLanguage: text('courseLanguage') as CourseLanguage,
									courseSyllabus: {
										introduction: text('introduction'),
										objectives: lines(input.objectives),
										weeklyPlan: readPlan(String(input.weeklyPlan ?? '')) as never,
										tools: lines(input.tools),
										textbooks: lines(input.textbooks),
										assessmentCriteria: text('assessmentCriteria'),
										examInfo: text('examInfo'),
										policies: text('policies'),
									},
									courseGrading: shares,
								},
							},
						});
						toast('Changes saved');
						router.push(`/courses/${course._id}`);
					}}
				>
					<fieldset className="shares">
						<legend>How the grade is made</legend>
						{(['assignment', 'test', 'attendance', 'exam'] as const).map((key) => (
							<Field
								key={key}
								label={{ assignment: 'Assignments', test: 'Tests', attendance: 'Attendance', exam: 'Exam' }[key]}
							>
								{(props) => (
									<input
										{...props}
										type="number"
										min={0}
										max={100}
										required
										value={shares[key]}
										onChange={(event) => setShares({ ...shares, [key]: Number(event.target.value) })}
									/>
								)}
							</Field>
						))}
						<p className={total === 100 ? 'muted' : 'error'}>Together {total}%. They must add up to 100%.</p>
					</fieldset>
				</EntityForm>
			</div>
			<History courseId={course._id} />
		</>
	);
}

function History({ courseId }: { courseId: string }) {
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_COURSE_HISTORY, {
		variables: { input: { page, limit: LIMIT, courseId } },
	});
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const { list, metaCounter } = data.getCourseHistory;
	return (
		<section>
			<h2>Changes</h2>
			<ChangeList list={list} />
			<Pagination page={page} limit={LIMIT} total={metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</section>
	);
}
