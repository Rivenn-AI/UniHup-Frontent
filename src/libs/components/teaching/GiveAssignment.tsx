'use client';

import { useQuery } from '@apollo/client/react';
import { useRouter } from 'next/navigation';
import { GET_MY_COURSES } from '@/apollo/queries';
import { useMember } from '@/libs/hooks/useMember';
import { Empty, Failed, Loading } from '../common/ui';
import { AssignmentForm } from '../learning/Assignments';

/** The same form as inside a subject, with the subject to choose first. */
export function GiveAssignment() {
	if (useMember().memberType !== 'TEACHER') return <Empty title="Only teachers give assignments" />;
	return <Give />;
}

function Give() {
	const router = useRouter();
	const { data, error, refetch } = useQuery(GET_MY_COURSES, {
		variables: { input: { page: 1, limit: 100, search: {} } },
	});
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const courses = data.getMyCourses.list.filter((course) => course.courseStatus === 'ACTIVE');

	return (
		<div className="page page--narrow">
			<h1>Give assignment</h1>
			{courses.length === 0 ? (
				<Empty title="No subject is assigned to you yet" />
			) : (
				<AssignmentForm
					courses={courses}
					onDone={(courseId, id) => router.push(`/courses/${courseId}/assignments/${id}`)}
				/>
			)}
		</div>
	);
}
