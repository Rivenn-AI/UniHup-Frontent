'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_COURSE_ATTENDANCE, GET_LESSONS } from '@/apollo/queries';
import { ATTENDANCE_OPEN_MINUTES, formatDay, formatPercent, formatTime, placeName } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import type { Lesson } from '@/libs/types';
import { Empty, Failed, Loading, Pagination } from '../common/ui';

const LIMIT = 20;

/** The teacher's attendance page of a subject: lessons, then every student's share. */
export function LessonList() {
	const { course } = useCourse();
	const [showsFuture, setShowsFuture] = useState(false);
	const [page, setPage] = useState(1);
	// A lesson counts as started when its attendance opens.
	const [edge] = useState(() => new Date(Date.now() + ATTENDANCE_OPEN_MINUTES * 60_000).toISOString());
	const { data, error, refetch } = useQuery(GET_LESSONS, {
		variables: {
			input: {
				page,
				limit: LIMIT,
				direction: showsFuture ? 'ASC' : 'DESC',
				search: { courseId: course._id, ...(showsFuture ? { startAt: edge } : { endAt: edge }) },
			},
		},
	});
	const result = data?.getLessons;
	const describe = (lesson: Lesson) => {
		if (lesson.lessonStatus === 'CANCELED') return 'Cancelled';
		if (lesson.lessonFinalizedAt) return 'Attendance closed';
		if (lesson.lessonStatus === 'VIDEO') return 'Video lesson';
		return showsFuture ? '' : 'Attendance open';
	};

	return (
		<>
			<div className="row row--between">
				<h2>Lessons</h2>
				<select
					aria-label="Which lessons"
					value={showsFuture ? 'future' : 'past'}
					onChange={(event) => {
						setShowsFuture(event.target.value === 'future');
						setPage(1);
					}}
				>
					<option value="past">Started and finished</option>
					<option value="future">Still to come</option>
				</select>
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<Empty title={showsFuture ? 'No lessons to come' : 'No lesson has started yet'} />
			) : (
				<ul className="items">
					{result.list.map((lesson) => (
						<li key={lesson._id}>
							<div>
								<h3>
									<Link href={`/courses/${course._id}/attendance/${lesson._id}`}>
										{formatDay(lesson.lessonStartAt)}, {formatTime(lesson.lessonStartAt)}
									</Link>
								</h3>
								<p className="muted">
									{[
										lesson.lessonTopic,
										lesson.lessonStatus !== 'VIDEO' && lesson.classroomData && placeName(lesson.classroomData),
									]
										.filter(Boolean)
										.join(', ')}
								</p>
							</div>
							<p>
								{describe(lesson)} <WaitingMark count={lesson.lessonWaiting} />
							</p>
						</li>
					))}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
			<Statistics courseId={course._id} />
		</>
	);
}

export function WaitingMark({ count }: { count: number | null }) {
	return count ? <span className="mark mark--waiting">Documents awaited: {count}</span> : null;
}

function Statistics({ courseId }: { courseId: string }) {
	const { data, error, refetch } = useQuery(GET_COURSE_ATTENDANCE, { variables: { courseId } });
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const list = data.getCourseAttendanceStatistics;
	return (
		<section>
			<h2>Attendance by student</h2>
			{list.length === 0 ? (
				<p className="muted">Numbers appear after you close the attendance of a lesson.</p>
			) : (
				<div className="scroll">
					<table>
						<thead>
							<tr>
								<th>Student</th>
								<th>Attendance</th>
								<th>Present</th>
								<th>Late</th>
								<th>Absent</th>
								<th>Excused</th>
							</tr>
						</thead>
						<tbody>
							{list.map((item) => (
								<tr key={item.memberData?._id}>
									<td>
										{item.memberData?.memberFullName}
										<small>{item.memberData?.memberNo}</small>
									</td>
									<td>{formatPercent(item.percent)}</td>
									<td>{item.present}</td>
									<td>{item.late}</td>
									<td>{item.absent}</td>
									<td>{item.excused}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</section>
	);
}
