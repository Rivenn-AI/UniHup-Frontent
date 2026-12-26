'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_NEW_SUBMISSIONS } from '@/apollo/queries';
import { formatDateTime } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import type { NewSubmission } from '@/libs/types';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { WorkDialog } from './Submissions';

const LIMIT = 20;

/** Work from all subjects of the teacher that still waits for a grade. */
export function NewSubmissions() {
	if (useMember().memberType !== 'TEACHER') return <Empty title="Submitted work is for teachers" />;
	return <List />;
}

function List() {
	const [page, setPage] = useState(1);
	const [open, setOpen] = useState<NewSubmission | null>(null);
	const { data, error, refetch } = useQuery(GET_NEW_SUBMISSIONS, {
		variables: { input: { page, limit: LIMIT } },
		pollInterval: 60_000,
		skipPollAttempt: () => document.hidden,
	});
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const { list, metaCounter } = data.getNewSubmissions;
	const total = metaCounter?.[0]?.total ?? 0;
	const lastPage = Math.max(1, Math.ceil(total / LIMIT));
	if (page > lastPage) setPage(lastPage); // the last work of the last page was graded

	return (
		<div className="page page--narrow">
			<h1>Submitted work</h1>
			{list.length === 0 ? (
				<Empty title="Nothing waits for a grade">
					<p>Work your students send appears here until you grade it.</p>
				</Empty>
			) : (
				<ul className="items">
					{list.map((item) => (
						<li key={item._id}>
							<div>
								<h2>{item.memberData?.memberFullName}</h2>
								<p>
									<Link href={`/courses/${item.courseId}/assignments/${item.assignmentData?._id}`}>
										{item.assignmentData?.assignmentTitle}
									</Link>
								</p>
								<p className="muted">
									{item.courseData?.courseTitle}, {item.submittedAt && formatDateTime(item.submittedAt)}
									{item.submissionStatus === 'LATE' && ', late'}
								</p>
							</div>
							<button className="btn" onClick={() => setOpen(item)}>
								Open work
							</button>
						</li>
					))}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={total} onPage={setPage} />
			{open && (
				<WorkDialog
					submission={open}
					maxScore={open.assignmentData?.assignmentMaxScore ?? 0}
					canGrade
					onClose={() => setOpen(null)}
				/>
			)}
		</div>
	);
}
