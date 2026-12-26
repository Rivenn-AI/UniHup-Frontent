'use client';

import {
	CREATE_DEPARTMENT,
	CREATE_FACULTY,
	CREATE_PROGRAM,
	REMOVE_DEPARTMENT,
	REMOVE_FACULTY,
	REMOVE_PROGRAM,
	UPDATE_DEPARTMENT,
	UPDATE_FACULTY,
	UPDATE_PROGRAM,
} from '@/apollo/mutations';
import { GET_DEPARTMENTS, GET_FACULTIES, GET_PROGRAMS } from '@/apollo/queries';
import { CODE_PATTERN, degreeNames } from '@/libs/config';
import type { DepartmentDetail, Faculty, Program } from '@/libs/types';
import type { FormField } from '../common/EntityForm';
import { EntitySelect, type ListDocument } from '../common/EntitySelect';
import { EntityPage } from './EntityPage';
import { Gate } from './Gate';
import { departments, faculties } from './sources';

const nameAndCode = (prefix: string): FormField[] => [
	{ name: `${prefix}Name`, label: 'Name', minLength: 2, maxLength: 150 },
	{
		name: `${prefix}Code`,
		label: 'Code',
		hint: 'Latin letters, numbers and hyphens, up to 20',
		pattern: CODE_PATTERN,
		maxLength: 20,
	},
];
const describe = (prefix: string): FormField => ({
	name: `${prefix}Desc`,
	label: 'Description',
	type: 'textarea',
	maxLength: 1000,
	isOptional: true,
});

export function Structure() {
	return (
		<Gate need="MANAGE_STRUCTURE">
			<div className="page">
				<h1>Structure</h1>
				<EntityPage<Faculty>
					title="Faculties"
					noun="faculty"
					query={GET_FACULTIES}
					search={{}}
					nameOf={(item) => item.facultyName}
					columns={[
						{ label: 'Name', show: (item) => item.facultyName },
						{ label: 'Code', show: (item) => item.facultyCode },
						{ label: 'Departments', show: (item) => item.facultyDepartments },
					]}
					fields={() => [...nameAndCode('faculty'), describe('faculty')]}
					create={CREATE_FACULTY}
					update={UPDATE_FACULTY}
					remove={REMOVE_FACULTY}
					removeNote="A faculty that still has departments cannot be removed."
				/>
				<EntityPage<DepartmentDetail>
					title="Departments"
					noun="department"
					query={GET_DEPARTMENTS as unknown as ListDocument<DepartmentDetail>}
					search={{}}
					nameOf={(item) => item.departmentName}
					columns={[
						{ label: 'Name', show: (item) => item.departmentName },
						{ label: 'Code', show: (item) => item.departmentCode },
						{ label: 'Faculty', show: (item) => item.facultyData?.facultyName },
						{ label: 'Programs', show: (item) => item.departmentPrograms },
					]}
					fields={(item) => [
						{
							name: 'facultyId',
							label: 'Faculty',
							render: (props) => (
								<EntitySelect {...props} source={faculties} currentLabel={item?.facultyData?.facultyName} />
							),
						},
						...nameAndCode('department'),
						describe('department'),
					]}
					create={CREATE_DEPARTMENT}
					update={UPDATE_DEPARTMENT}
					remove={REMOVE_DEPARTMENT}
					removeNote="A department that is still in use cannot be removed."
				/>
				<EntityPage<Program>
					title="Programs"
					noun="program"
					query={GET_PROGRAMS}
					search={{}}
					nameOf={(item) => item.programName}
					columns={[
						{ label: 'Name', show: (item) => item.programName },
						{ label: 'Code', show: (item) => item.programCode },
						{ label: 'Degree', show: (item) => degreeNames[item.programDegree] },
						{ label: 'Graduation credits', show: (item) => item.programCredits },
						{ label: 'Department', show: (item) => item.departmentData?.departmentName },
					]}
					fields={(item) => [
						{
							name: 'departmentId',
							label: 'Department',
							render: (props) => (
								<EntitySelect {...props} source={departments} currentLabel={item?.departmentData?.departmentName} />
							),
						},
						...nameAndCode('program'),
						{
							name: 'programDegree',
							label: 'Degree',
							type: 'select',
							options: Object.entries(degreeNames).map(([value, label]) => ({ value, label })),
						},
						{ name: 'programCredits', label: 'Graduation credits', type: 'number', min: 1, max: 1000 },
						describe('program'),
					]}
					create={CREATE_PROGRAM}
					update={UPDATE_PROGRAM}
					remove={REMOVE_PROGRAM}
					removeNote="A program that still has students cannot be removed."
				/>
			</div>
		</Gate>
	);
}
