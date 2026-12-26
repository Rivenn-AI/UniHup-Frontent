import {
	GET_CLASSROOMS,
	GET_DEPARTMENTS,
	GET_FACULTIES,
	GET_MEMBERS,
	GET_PROGRAMS,
	GET_SEMESTERS,
	GET_SUBJECTS,
} from '@/apollo/queries';
import { placeName } from '@/libs/config';
import type { ClassroomDetail, Department, Faculty, MemberRow, Program, Semester, Subject } from '@/libs/types';
import type { EntitySource } from '../common/EntitySelect';

/** Lists that forms choose from. */
export const faculties: EntitySource<Faculty> = {
	query: GET_FACULTIES,
	search: {},
	show: (item) => item.facultyName,
};
export const departments: EntitySource<Department> = {
	query: GET_DEPARTMENTS,
	search: {},
	show: (item) => item.departmentName,
};
export const programs: EntitySource<Program> = {
	query: GET_PROGRAMS,
	search: {},
	show: (item) => `${item.programName}, ${item.departmentData?.departmentName ?? item.programCode}`,
};
export const semesters: EntitySource<Semester> = { query: GET_SEMESTERS, show: (item) => item.semesterName };
export const subjects: EntitySource<Subject> = {
	query: GET_SUBJECTS,
	search: {},
	show: (item) => `${item.subjectCode} ${item.subjectName}`,
};
export const classrooms: EntitySource<ClassroomDetail> = {
	query: GET_CLASSROOMS,
	search: {},
	show: (item) => `${placeName(item)} (${item.classroomCapacity} seats)`,
};
const member = (item: MemberRow) => `${item.memberFullName}, ${item.memberNo}`;
export const teachers: EntitySource<MemberRow> = {
	query: GET_MEMBERS,
	search: { memberType: 'TEACHER', memberStatus: 'ACTIVE' },
	show: member,
};
export const students: EntitySource<MemberRow> = {
	query: GET_MEMBERS,
	search: { memberType: 'STUDENT', memberStatus: 'ACTIVE' },
	show: member,
};
