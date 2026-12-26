'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CREATE_COURSE } from '@/apollo/mutations';
import { GET_COURSES } from '@/apollo/queries';
import { languageNames } from '@/libs/config';
import { useSemesters } from '@/libs/hooks/useSemesters';
import type { Course } from '@/libs/types';
import type { FormField } from '../common/EntityForm';
import { EntitySelect } from '../common/EntitySelect';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { semesters as semesterSource, subjects, teachers } from './sources';

export const courseStatusNames = { ACTIVE: 'Running', COMPLETED: 'Finished', DELETE: 'Removed' };
export const courseFields: FormField[] = [
	{ name: 'courseSection', label: 'Section', hint: 'For example A or 01', maxLength: 10 },
	{
		name: 'courseLanguage',
		label: 'Language of teaching',
		type: 'select',
		options: Object.entries(languageNames).map(([value, label]) => ({ value, label })),
	},
	{ name: 'courseCapacity', label: 'Places', type: 'number', min: 1, max: 1000 },
];

export function Courses() {
	const { semesters } = useSemesters();
	const [semesterId, setSemesterId] = useState('');
	return (
		<Gate need="MANAGE_ACADEMICS">
			<div className="page">
				<h1>Subjects by semester</h1>
				<EntityPage<Course>
					title="Taught subjects"
					noun="section"
					query={GET_COURSES}
					search={{ semesterId: semesterId || undefined }}
					filters={
						<select aria-label="Semester" value={semesterId} onChange={(event) => setSemesterId(event.target.value)}>
							<option value="">All semesters</option>
							{semesters.map((item) => (
								<option key={item._id} value={item._id}>
									{item.semesterName}
								</option>
							))}
						</select>
					}
					nameOf={(item) => item.courseTitle}
					columns={[
						{
							label: 'Subject',
							show: (item) => (
								<>
									<Link href={`/manage/courses/${item._id}`}>{item.courseTitle}</Link>
									<small>
										{item.courseCode}, section {item.courseSection}
									</small>
								</>
							),
						},
						{ label: 'Teacher', show: (item) => item.teacherData?.memberFullName },
						{ label: 'Semester', show: (item) => item.semesterData?.semesterName },
						{ label: 'Students', show: (item) => `${item.courseEnrolled} of ${item.courseCapacity}` },
						{ label: 'State', show: (item) => courseStatusNames[item.courseStatus] },
					]}
					fields={() => [
						{
							name: 'subjectId',
							label: 'Subject from the catalogue',
							render: (props) => <EntitySelect {...props} source={subjects} />,
						},
						{
							name: 'semesterId',
							label: 'Semester',
							render: (props) => <EntitySelect {...props} source={semesterSource} />,
						},
						{
							name: 'teacherId',
							label: 'Teacher',
							render: (props) => <EntitySelect {...props} source={teachers} />,
						},
						...courseFields,
					]}
					create={CREATE_COURSE}
				/>
			</div>
		</Gate>
	);
}
