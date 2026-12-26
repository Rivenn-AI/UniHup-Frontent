'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_TESTS } from '@/apollo/queries';
import { formatDateTime, plural } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { Test } from '@/libs/types';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 20;
const attemptNames = { IN_PROGRESS: 'Started', SUBMITTED: 'Waiting for grading', GRADED: 'Finished' };

export function Tests() {
	const isTeacher = useMember().memberType === 'TEACHER';
	const { course } = useCourse();
	const now = useNow();
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useQuery(GET_TESTS, {
		variables: { input: { page, limit: LIMIT, courseId: course._id } },
	});
	const result = data?.getTests;
	const root = `/courses/${course._id}/tests`;

	const describe = (item: Test) => {
		const isOver = new Date(item.testEndAt).getTime() < now;
		if (isTeacher) {
			if (item.testStatus === 'DRAFT') return 'Draft, students cannot see it';
			return `${plural(item.testAttempts, 'student')} started`;
		}
		if (item.myAttemptStatus) return attemptNames[item.myAttemptStatus];
		if (isOver) return 'Missed';
		return new Date(item.testStartAt).getTime() > now ? 'Not open yet' : 'Open now';
	};

	return (
		<>
			<div className="row row--between">
				<h2>Tests</h2>
				{isTeacher && course.courseStatus === 'ACTIVE' && (
					<Link className="btn btn--primary" href={`${root}/new`}>
						Create test
					</Link>
				)}
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<Empty title="No tests yet" />
			) : (
				<ul className="items">
					{result.list.map((item) => (
						<li key={item._id}>
							<div>
								<h3>
									<Link href={`${root}/${item._id}`}>{item.testTitle}</Link>
								</h3>
								<p className="muted">
									{formatDateTime(item.testStartAt)} to {formatDateTime(item.testEndAt)},{' '}
									{plural(item.testDuration, 'minute')}
								</p>
							</div>
							<p>{describe(item)}</p>
						</li>
					))}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</>
	);
}
