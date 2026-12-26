'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_MY_COURSES } from '@/apollo/queries';
import { periodHint, plural } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import type { Semester } from '@/libs/types';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { CourseRow } from './CourseRow';

const LIMIT = 20;

export function MyCourses() {
	return (
		<div className="page">
			<h1>Subjects</h1>
			<CourseList />
		</div>
	);
}

/** Every subject of mine, or only those of one semester. */
export function CourseList({ semester }: { semester?: Semester }) {
	const isStudent = useMember().memberType === 'STUDENT';
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_MY_COURSES, {
		variables: { input: { page, limit: LIMIT, search: { semesterId: semester?._id } } },
	});
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const { list, metaCounter } = data.getMyCourses;

	return (
		<>
			{list.length === 0 && (
				<Empty
					title={
						semester
							? `You had no subjects in ${semester.semesterName}`
							: isStudent
								? 'You have no subjects yet'
								: 'No subject is assigned to you yet'
					}
				>
					{isStudent && !semester && (
						<Link className="btn btn--primary" href="/registration">
							Go to registration
						</Link>
					)}
				</Empty>
			)}
			{list.length > 0 && <p className="muted">{periodHint}</p>}
			<ul className="courses courses--open">
				{list.map((course) => (
					<CourseRow
						key={course._id}
						course={course}
						notes={[
							!isStudent && plural(course.courseEnrolled, 'student'),
							!semester && course.semesterData?.semesterName,
							course.courseStatus === 'COMPLETED' && 'completed',
						]}
					/>
				))}
			</ul>
			<Pagination page={page} limit={LIMIT} total={metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</>
	);
}
