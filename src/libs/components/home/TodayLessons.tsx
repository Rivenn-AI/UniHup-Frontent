'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_LESSONS } from '@/apollo/queries';
import { ATTENDANCE_OPEN_MINUTES, formatTime, placeName, videoPath } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { Lesson } from '@/libs/types';
import { Failed, Loading } from '../common/ui';
import { QrDialog } from '../course/QrDialog';

/** From midnight to midnight of a day written by `toDateString`. */
const dayRange = (day: string) => {
	const start = new Date(day);
	const end = new Date(start);
	end.setDate(end.getDate() + 1);
	return { startAt: start.toISOString(), endAt: end.toISOString() };
};

/** Where a lesson stands now, and whether the API accepts attendance for it. */
export const lessonState = (lesson: Lesson, now: number, isStudent: boolean) => {
	const start = new Date(lesson.lessonStartAt).getTime();
	const end = new Date(lesson.lessonEndAt).getTime();
	if (lesson.lessonStatus === 'CANCELED') return { text: 'Cancelled', isOpen: false };
	if (lesson.lessonFinalizedAt) return { text: 'Attendance recorded', isOpen: false };
	if (lesson.lessonStatus === 'VIDEO') {
		const percent = lesson.lessonWatchedPercent;
		return { text: percent == null ? 'Video lesson' : `Video lesson, ${percent}% watched`, isOpen: false };
	}
	if (now > end) return { text: 'Finished', isOpen: false };
	const opensAt = start - ATTENDANCE_OPEN_MINUTES * 60_000;
	if (now >= opensAt) return { text: now < start ? 'Starts soon' : 'In progress', isOpen: true };
	return { text: isStudent ? `Attendance opens at ${formatTime(new Date(opensAt))}` : '', isOpen: false };
};

/** Today's lessons of a subject, with the attendance code while the API accepts it. */
export function TodayLessons({ courseId }: { courseId: string }) {
	const isStudent = useMember().memberType === 'STUDENT';
	const now = useNow();
	const range = dayRange(new Date(now).toDateString());
	const [open, setOpen] = useState<Lesson | null>(null);
	const { data, error, refetch } = useQuery(GET_LESSONS, {
		variables: { input: { page: 1, limit: 50, search: { courseId, ...range } } },
	});

	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const lessons = data.getLessons.list;
	if (!lessons.length) return <p className="muted">No lessons today.</p>;

	return (
		<>
			<ol className="today">
				{lessons.map((lesson) => {
					const state = lessonState(lesson, now, isStudent);
					const video = videoPath(lesson);
					return (
						<li key={lesson._id} className={state.isOpen ? 'is-open' : undefined}>
							<p className="today__time">
								{formatTime(lesson.lessonStartAt)}
								<span> to {formatTime(lesson.lessonEndAt)}</span>
							</p>
							<div>
								<h3>
									<Link href={`/courses/${lesson.courseId}`}>{lesson.courseData?.courseTitle}</Link>
								</h3>
								{lesson.lessonTopic && <p>{lesson.lessonTopic}</p>}
								<p className="muted">
									{[
										lesson.lessonStatus !== 'VIDEO' && lesson.classroomData && placeName(lesson.classroomData),
										state.text,
									]
										.filter(Boolean)
										.join('. ')}
								</p>
							</div>
							{video && (
								<Link className="btn btn--primary" href={video}>
									{isStudent ? 'Watch the lesson' : 'Open the video'}
								</Link>
							)}
							{!isStudent && state.isOpen && (
								<Link className="btn btn--primary" href={`/courses/${lesson.courseId}/attendance/${lesson._id}`}>
									Open attendance
								</Link>
							)}
							{isStudent && state.isOpen && (
								<button className="btn btn--primary" onClick={() => setOpen(lesson)}>
									Show attendance code
								</button>
							)}
						</li>
					);
				})}
			</ol>
			{open && <QrDialog lesson={open} onClose={() => setOpen(null)} />}
		</>
	);
}
