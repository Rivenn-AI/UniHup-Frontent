'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GET_COURSE, GET_COURSE_COUNTERS, GET_MY_ENROLLMENTS } from '@/apollo/queries';
import { colorStyle } from '@/libs/config';
import { CourseContext } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { Empty, Failed, Loading } from '../common/ui';

export function CourseShell({ courseId, children }: { courseId: string; children: React.ReactNode }) {
	const member = useMember();
	const pathname = usePathname();
	const isStudent = member.memberType === 'STUDENT';
	const course = useQuery(GET_COURSE, { variables: { id: courseId } });
	const enrollments = useQuery(GET_MY_ENROLLMENTS, {
		variables: { input: { page: 1, limit: 20, search: { courseId } } },
		skip: !isStudent,
	});

	const isEnrolled = !!enrollments.data?.getMyEnrollments.list.some((item) => item.enrollmentStatus !== 'DROPPED');
	const counters = useQuery(GET_COURSE_COUNTERS, {
		variables: { courseId },
		skip: !isEnrolled,
		pollInterval: 60_000,
		skipPollAttempt: () => document.hidden,
	}).data?.getCourseCounters;

	const error = (!course.data && course.error) || (isStudent && !enrollments.data && enrollments.error);
	if (error) {
		const retry = () => void Promise.all([course.refetch(), isStudent && enrollments.refetch()]).catch(() => {});
		return <Failed error={error} retry={retry} />;
	}
	if (!course.data || (isStudent && !enrollments.data)) return <Loading />;

	const item = course.data.getCourse;
	const isInside = isStudent ? isEnrolled : item.teacherId === member._id;
	const root = `/courses/${courseId}`;
	const sections = [
		{ path: '', label: 'About' },
		{ path: '/assignments', label: 'Assignments', count: counters?.unreadAssignments },
		{ path: '/materials', label: 'Materials', count: counters?.unreadMaterials },
		{ path: '/tests', label: 'Tests', count: counters?.availableTests },
		{ path: '/classmates', label: isStudent ? 'Classmates' : 'Students' },
		{ path: '/messages', label: 'Messages', count: counters?.unreadMessages },
		{ path: '/attendance', label: 'Attendance' },
		{ path: '/grades', label: 'Grades' },
	];

	return (
		<CourseContext value={{ course: item, isInside }}>
			<header className={pathname === root ? 'subject' : 'subject subject--small'} style={colorStyle(item.courseColor)}>
				<h1>{item.courseTitle}</h1>
				<p>
					{item.courseCode}, section {item.courseSection}
					{item.semesterData && `, ${item.semesterData.semesterName}`}
				</p>
			</header>
			<div className={isInside ? 'inside' : 'page'}>
				{isInside && (
					<nav className="inside__nav" aria-label="Subject">
						{sections.map(({ path, label, count }) => {
							const href = root + path;
							const isCurrent = path ? pathname.startsWith(href) : pathname === root;
							return (
								<Link key={href} href={href} aria-current={isCurrent ? 'page' : undefined}>
									{label}
									{!!count && (
										<b className="count">
											{count}
											<span className="visually-hidden"> new</span>
										</b>
									)}
								</Link>
							);
						})}
					</nav>
				)}
				<div className="inside__body">
					{isInside || pathname === root ? (
						children
					) : (
						<Empty title="Only members of this subject can open this page">
							<Link className="btn" href={root}>
								About the subject
							</Link>
						</Empty>
					)}
				</div>
			</div>
		</CourseContext>
	);
}
