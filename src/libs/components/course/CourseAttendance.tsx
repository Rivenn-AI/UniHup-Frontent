'use client';

import { useQuery } from '@apollo/client/react';
import { useState } from 'react';
import { GET_MY_ATTENDANCES, GET_MY_ATTENDANCE_STATISTICS } from '@/apollo/queries';
import { attendanceNames, formatDate, formatPercent, formatTime, isWaiting } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';
import { Failed, Figures, Loading, Pagination } from '../common/ui';
import { TodayLessons } from '../home/TodayLessons';
import { LessonList } from '../teaching/LessonList';

const LIMIT = 20;

export function CourseAttendance() {
	return useMember().memberType === 'STUDENT' ? <MyAttendance /> : <LessonList />;
}

function MyAttendance() {
	const { course } = useCourse();
	const [page, setPage] = useState(1);
	const history = useQuery(GET_MY_ATTENDANCES, {
		variables: { input: { page, limit: LIMIT, search: { courseId: course._id } } },
	});
	const statistics = useQuery(GET_MY_ATTENDANCE_STATISTICS);
	const mine = statistics.data?.getMyAttendanceStatistics.find((item) => item.courseData?._id === course._id);
	const result = history.data?.getMyAttendances;

	return (
		<>
			<h2>Today</h2>
			<TodayLessons courseId={course._id} />
			<h2>Attendance so far</h2>
			{mine && (
				<Figures
					items={[
						{ name: 'Attendance', value: formatPercent(mine.percent) },
						{ name: 'Present', value: String(mine.present) },
						{ name: 'Late', value: String(mine.late) },
						{ name: 'Absent', value: String(mine.absent) },
						{ name: 'Excused', value: String(mine.excused) },
					]}
				/>
			)}
			{history.error && !result ? (
				<Failed error={history.error} retry={() => void history.refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<p className="muted">Nothing is recorded yet. A lesson appears here after the teacher closes its attendance.</p>
			) : (
				<div className="scroll">
					<table>
						<thead>
							<tr>
								<th>Lesson</th>
								<th>Result</th>
								<th>Checked in</th>
							</tr>
						</thead>
						<tbody>
							{result.list.map((item) => (
								<tr key={item._id}>
									<td>
										{item.lessonData && formatDate(item.lessonData.lessonStartAt)}
										{item.lessonData?.lessonTopic && <small>{item.lessonData.lessonTopic}</small>}
									</td>
									<td>
										<span className={`mark mark--${isWaiting(item) ? 'waiting' : item.attendanceStatus.toLowerCase()}`}>
											{isWaiting(item) ? 'Absent, document needed' : attendanceNames[item.attendanceStatus]}
										</span>
										{item.attendanceReason && <small>{item.attendanceReason}</small>}
									</td>
									<td>{item.checkedInAt ? formatTime(item.checkedInAt) : ''}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</>
	);
}
