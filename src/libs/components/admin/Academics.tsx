'use client';

import { useState } from 'react';
import {
	CREATE_CLASSROOM,
	CREATE_SEMESTER,
	CREATE_SUBJECT,
	REMOVE_CLASSROOM,
	REMOVE_SEMESTER,
	REMOVE_SUBJECT,
	UPDATE_CLASSROOM,
	UPDATE_SEMESTER,
	UPDATE_SUBJECT,
} from '@/apollo/mutations';
import { GET_CLASSROOMS, GET_COURSES, GET_SEMESTERS, GET_SUBJECTS } from '@/apollo/queries';
import { CODE_PATTERN, formatDateTime, formatPlainDate } from '@/libs/config';
import { useSemesters } from '@/libs/hooks/useSemesters';
import type { ClassroomDetail, Course, Semester, Subject } from '@/libs/types';
import { EntityMultiSelect, EntitySelect } from '../common/EntitySelect';
import { Failed, Loading } from '../common/ui';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { departments, subjects } from './sources';

export function Academics() {
	return (
		<Gate need="MANAGE_ACADEMICS">
			<Semesters />
		</Gate>
	);
}

/** One semester at a time. What was taught in a past one can be looked at and searched, but not changed. */
function Semesters() {
	const { semesters, current, isPast, isLoaded, error, refetch } = useSemesters();
	const [semesterId, setSemesterId] = useState('');
	if (error && !isLoaded) return <Failed error={error} retry={() => void refetch()} />;
	if (!isLoaded) return <Loading />;

	// The newest is first, so the last one that is not over is the next to start.
	const usual = current ?? semesters.filter((item) => !isPast(item)).at(-1) ?? semesters[0];
	const semester = semesters.find((item) => item._id === semesterId) ?? usual;
	const past = semester && isPast(semester) ? semester : null;
	return (
		<div className="page">
			<h1>Semesters</h1>
			<EntityPage<Semester>
				title="Semester"
				noun="semester"
				query={GET_SEMESTERS}
				only={semester?._id ?? ''}
				filters={
					semester && (
						<select aria-label="Semester" value={semester._id} onChange={(event) => setSemesterId(event.target.value)}>
							{semesters.map((item) => (
								<option key={item._id} value={item._id}>
									{item.semesterName}
									{item._id === current?._id && ' (current)'}
								</option>
							))}
						</select>
					)
				}
				onCreated={(result) => setSemesterId((result as { _id: string })._id)}
				nameOf={(item) => item.semesterName}
				columns={[
					{
						label: 'Lessons',
						show: (item) => `${formatPlainDate(item.semesterStartDate)} to ${formatPlainDate(item.semesterEndDate)}`,
					},
					{
						label: 'Registration',
						show: (item) => `${formatDateTime(item.registrationStartAt)} to ${formatDateTime(item.registrationEndAt)}`,
					},
				]}
				fields={() => [
					{ name: 'semesterYear', label: 'Year', type: 'number', min: 2000, max: 2100 },
					{
						name: 'semesterTerm',
						label: 'Semester',
						type: 'select',
						options: [
							{ value: 'SPRING', label: 'Spring (1)' },
							{ value: 'FALL', label: 'Fall (2)' },
						],
						hint: 'A year has one spring and one fall semester.',
					},
					{ name: 'semesterStartDate', label: 'First day', type: 'date' },
					{ name: 'semesterEndDate', label: 'Last day', type: 'date' },
					{ name: 'registrationStartAt', label: 'Registration opens', type: 'datetime' },
					{ name: 'registrationEndAt', label: 'Registration closes', type: 'datetime' },
				]}
				create={CREATE_SEMESTER}
				update={UPDATE_SEMESTER}
				remove={REMOVE_SEMESTER}
				removeNote="A semester that already has subjects cannot be removed."
			/>
			{past && <p className="muted">{past.semesterName} is over. Its subjects and classrooms can only be viewed.</p>}
			{past ? (
				<EntityPage<Course>
					key={past._id}
					title={`Subjects of ${past.semesterName}`}
					noun="subject"
					isShort
					query={GET_COURSES}
					search={{ semesterId: past._id }}
					nameOf={(item) => item.courseTitle}
					columns={[
						{ label: 'Code', show: (item) => item.courseCode },
						{ label: 'Name', show: (item) => item.courseTitle },
						{ label: 'Section', show: (item) => item.courseSection },
						{ label: 'Credits', show: (item) => item.courseCredits },
						{ label: 'Department', show: (item) => item.departmentData?.departmentName },
						{ label: 'Teacher', show: (item) => item.teacherData?.memberFullName },
						{ label: 'Students', show: (item) => item.courseEnrolled },
					]}
					fields={() => []}
				/>
			) : (
				<EntityPage<Subject>
					isShort
					title="Catalogue of subjects"
					noun="subject"
					query={GET_SUBJECTS}
					search={{}}
					nameOf={(item) => item.subjectName}
					columns={[
						{ label: 'Code', show: (item) => item.subjectCode },
						{ label: 'Name', show: (item) => item.subjectName },
						{ label: 'Credits', show: (item) => item.subjectCredits },
						{ label: 'Department', show: (item) => item.departmentData?.departmentName },
						{
							label: 'Required before',
							show: (item) => item.prerequisiteData?.map((other) => other.subjectCode).join(', '),
						},
					]}
					toValues={({ prerequisiteData: _items, ...item }) => ({ ...item, departmentData: undefined })}
					fields={(item) => [
						...(item
							? []
							: [
									{
										name: 'departmentId',
										label: 'Department',
										render: (props: { id: string; name: string; defaultValue: string; required: boolean }) => (
											<EntitySelect {...props} source={departments} />
										),
									},
								]),
						{ name: 'subjectCode', label: 'Code', pattern: CODE_PATTERN, maxLength: 20, hint: 'For example CS201' },
						{ name: 'subjectName', label: 'Name', minLength: 2, maxLength: 150 },
						{ name: 'subjectCredits', label: 'Credits', type: 'number', min: 1, max: 30 },
						{ name: 'subjectDesc', label: 'Description', type: 'textarea', maxLength: 2000, isOptional: true },
						{
							name: 'prerequisiteIds',
							label: 'Subjects a student must pass before',
							type: 'checks',
							render: ({ id, name }) => (
								<EntityMultiSelect
									id={id}
									name={name}
									source={subjects}
									defaultItems={(item?.prerequisiteData ?? []).map((other) => ({
										_id: other._id,
										label: `${other.subjectCode} ${other.subjectName}`,
									}))}
								/>
							),
						},
					]}
					create={CREATE_SUBJECT}
					update={UPDATE_SUBJECT}
					remove={REMOVE_SUBJECT}
					removeNote="A subject that is taught in a semester cannot be removed."
				/>
			)}
			<EntityPage<ClassroomDetail>
				key={past?._id ?? 'now'}
				title={past ? `Classrooms of ${past.semesterName}` : 'Classrooms'}
				noun="classroom"
				isShort
				query={GET_CLASSROOMS}
				search={{ semesterId: past?._id }}
				nameOf={(item) => item.classroomName}
				columns={[
					{ label: 'Name', show: (item) => item.classroomName },
					{ label: 'Building', show: (item) => item.classroomBuilding },
					{ label: 'Seats', show: (item) => item.classroomCapacity },
					...(past ? [] : [{ label: 'Scanners', show: (item: ClassroomDetail) => item.classroomDevices }]),
				]}
				fields={() => [
					{ name: 'classroomName', label: 'Name or number', maxLength: 100 },
					{ name: 'classroomBuilding', label: 'Building', maxLength: 100, isOptional: true },
					{ name: 'classroomCapacity', label: 'Seats', type: 'number', min: 1, max: 5000 },
				]}
				create={past ? undefined : CREATE_CLASSROOM}
				update={past ? undefined : UPDATE_CLASSROOM}
				remove={past ? undefined : REMOVE_CLASSROOM}
				removeNote="A classroom with lessons or scanners cannot be removed."
			/>
		</div>
	);
}
