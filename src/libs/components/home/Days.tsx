'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { GET_MY_DAYS, GET_NEW_SUBMISSION_COUNT } from '@/apollo/queries';
import {
	colorStyle,
	dueText,
	durationText,
	formatDay,
	formatTime,
	placeName,
	plural,
	VIDEO_PASS_PERCENT,
	videoPath,
	weekdays,
} from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { Assignment, Lesson } from '@/libs/types';
import { Icon } from '../common/Icon';
import { Failed, Loading } from '../common/ui';
import { QrDialog } from '../course/QrDialog';
import { lessonState } from './TodayLessons';

const LESSON_DAYS = 14;
const DEADLINE_DAYS = 30;

const addDays = (day: string, count: number) => {
	const date = new Date(day);
	date.setDate(date.getDate() + count);
	return date;
};
const dayOf = (lesson: Lesson) => new Date(lesson.lessonStartAt).toDateString();
const isToDo = ({ mySubmissionStatus: status }: Pick<Assignment, 'mySubmissionStatus'>) =>
	!status || status === 'NOT_STARTED' || status === 'IN_PROGRESS';

/**
 * What a teacher or a student needs now: the lesson of this moment, the rest of the day and the next work.
 * A student has the days of the week only on a phone; wider screens show the timetable instead.
 */
export function Days() {
	const isStudent = useMember().memberType === 'STUDENT';
	const now = useNow();
	const today = new Date(now).toDateString();
	const [chosen, setChosen] = useState<string | null>(null);
	const [open, setOpen] = useState<Lesson | null>(null);
	const day = chosen ?? today;
	const monday = addDays(today, 1 - (new Date(today).getDay() || 7));
	const { data, error, refetch } = useQuery(GET_MY_DAYS, {
		variables: {
			lessonsFrom: monday.toISOString(),
			lessonsTo: addDays(today, LESSON_DAYS).toISOString(),
			deadlinesFrom: new Date(today).toISOString(),
			deadlinesTo: addDays(today, DEADLINE_DAYS).toISOString(),
		},
	});

	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const lessons = data.getLessons.list;
	const due = data.getAssignments.list.find(
		(item) => new Date(item.assignmentDeadlineAt).getTime() > now && isToDo(item),
	);

	const videos = lessons.filter(
		(item) => item.lessonVideoId && !item.lessonFinalizedAt && (item.lessonWatchedPercent ?? 0) < VIDEO_PASS_PERCENT,
	);

	const lessonsOn = (key: string) => lessons.filter((item) => dayOf(item) === key);
	const week = weekdays
		.map((name, index) => ({ name, key: addDays(monday.toDateString(), index).toDateString() }))
		.filter(({ key }, index) => index < 5 || key === today || lessonsOn(key).length > 0);
	const list = lessonsOn(day);
	const main =
		day === today
			? list.find((item) => item.lessonStatus === 'SCHEDULED' && new Date(item.lessonEndAt).getTime() >= now)
			: undefined;
	const rest = list.filter((item) => item !== main);
	const later = lessons.find((item) => dayOf(item) !== today && new Date(item.lessonStartAt).getTime() > now);
	const laterDay = day === today && later ? dayOf(later) : null;

	const show = (items: Lesson[]) => (
		<ol className="days__list">
			{items.map((item) => (
				<Row key={item._id} lesson={item} now={now} onCode={() => setOpen(item)} />
			))}
		</ol>
	);

	return (
		<div className={`days${isStudent ? '' : ' days--teacher'}`}>
			<div className="days__flow">
				{lessons.length > 0 && (
					<div className="days__strip" role="group" aria-label="Days of this week">
						{week.map(({ name, key }) => {
							const items = lessonsOn(key).filter((item) => item.lessonStatus !== 'CANCELED');
							return (
								<button
									key={key}
									aria-pressed={key === day}
									aria-current={key === today ? 'date' : undefined}
									aria-label={`${formatDay(key)}, ${items.length ? plural(items.length, 'lesson') : 'no lessons'}`}
									onClick={() => setChosen(key === today ? null : key)}
								>
									{name.slice(0, 3)}
									<b>{new Date(key).getDate()}</b>
									<span className="days__marks">
										{items.slice(0, 4).map((item) => (
											<i key={item._id} style={{ background: item.courseData?.courseColor }} />
										))}
									</span>
								</button>
							);
						})}
					</div>
				)}
				<section>
					<h2 className={day === today ? 'visually-hidden' : undefined}>{day === today ? 'Today' : formatDay(day)}</h2>
					{main && <Main lesson={main} now={now} onCode={() => setOpen(main)} />}
					{rest.length > 0 && show(rest)}
					{!list.length && (
						<p className="days__free">{day === today ? 'No lessons today.' : 'No lessons on this day.'}</p>
					)}
				</section>
				{laterDay && (
					<section className="days__later">
						<h2>{laterDay === addDays(today, 1).toDateString() ? 'Tomorrow' : formatDay(laterDay)}</h2>
						{show(lessonsOn(laterDay))}
					</section>
				)}
			</div>
			<section className="days__next">
				<h2>{isStudent ? 'Due next' : 'To grade'}</h2>
				{isStudent &&
					videos.map((item) => (
						<NextLink
							key={item._id}
							href={videoPath(item)!}
							title={item.courseData?.courseTitle ?? 'Video lesson'}
							notes={[
								`Video for the lesson on ${formatDay(item.lessonStartAt)}`,
								`${item.lessonWatchedPercent ?? 0}% watched`,
							]}
						/>
					))}
				{!isStudent ? (
					<ToGrade />
				) : due ? (
					<NextLink
						href={`/courses/${due.courseId}/assignments/${due._id}`}
						title={due.assignmentTitle}
						notes={[due.courseData?.courseTitle, dueText(due.assignmentDeadlineAt, now)]}
					/>
				) : videos.length ? null : (
					<p className="days__free">No assignment is due in the next {DEADLINE_DAYS} days.</p>
				)}
			</section>
			{open && <QrDialog lesson={open} onClose={() => setOpen(null)} />}
		</div>
	);
}

function NextLink({ href, title, notes }: { href: string; title: string; notes: (string | undefined)[] }) {
	return (
		<Link className="days__link" href={href}>
			<span>
				<strong>{title}</strong>
				{notes.map((note) => note && <small key={note}>{note}</small>)}
			</span>
			<Icon name="next" size={20} />
		</Link>
	);
}

/** The same count as in the menu, so it is asked only once. */
function ToGrade() {
	const { data, error, refetch } = useQuery(GET_NEW_SUBMISSION_COUNT);
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	const count = data.getNewSubmissionCount;
	if (!count) return <p className="days__free">All submitted work is graded.</p>;
	return <NextLink href="/submissions" title={plural(count, 'submission')} notes={['Open the submitted work']} />;
}

interface LessonProps {
	lesson: Lesson;
	now: number;
	onCode: () => void;
}

function Attendance({ lesson, onCode }: Omit<LessonProps, 'now'>) {
	if (useMember().memberType === 'STUDENT') {
		return (
			<button className="btn" onClick={onCode}>
				Show attendance code
			</button>
		);
	}
	return (
		<Link className="btn" href={`/courses/${lesson.courseId}/attendance/${lesson._id}`}>
			Open attendance
		</Link>
	);
}

/** The lesson that is running or comes next today. */
function Main({ lesson, now, onCode }: LessonProps) {
	const isStudent = useMember().memberType === 'STUDENT';
	const start = new Date(lesson.lessonStartAt).getTime();
	const end = new Date(lesson.lessonEndAt).getTime();
	const isRunning = now >= start;
	const state = lessonState(lesson, now, isStudent);
	return (
		<article className="days__main" style={colorStyle(lesson.courseData?.courseColor)}>
			<p className="row row--between">
				<span>{isRunning ? 'In progress' : 'Next lesson'}</span>
				<span>{isRunning ? `${durationText(end - now)} left` : `In ${durationText(start - now)}`}</span>
			</p>
			<h3>
				<Link href={`/courses/${lesson.courseId}`}>{lesson.courseData?.courseTitle}</Link>
			</h3>
			<p>
				{formatTime(lesson.lessonStartAt)} to {formatTime(lesson.lessonEndAt)}
				{lesson.classroomData && `, ${placeName(lesson.classroomData)}`}
			</p>
			{lesson.lessonTopic && <p>{lesson.lessonTopic}</p>}
			{isRunning && (
				<div
					className="days__passed"
					style={{ '--passed': `${((now - start) / (end - start)) * 100}%` } as CSSProperties}
					aria-hidden="true"
				/>
			)}
			{state.isOpen ? <Attendance lesson={lesson} onCode={onCode} /> : state.text && <p>{state.text}</p>}
		</article>
	);
}

function Row({ lesson, now, onCode }: LessonProps) {
	const isStudent = useMember().memberType === 'STUDENT';
	const state = lessonState(lesson, now, isStudent);
	const isToday = dayOf(lesson) === new Date(now).toDateString();
	const video = videoPath(lesson);
	const isOver =
		lesson.lessonStatus === 'CANCELED' ||
		(new Date(lesson.lessonEndAt).getTime() < now && (!video || !!lesson.lessonFinalizedAt));
	return (
		<li className={isOver ? 'is-over' : undefined}>
			<p className="days__time">
				{formatTime(lesson.lessonStartAt)}
				<small>{formatTime(lesson.lessonEndAt)}</small>
			</p>
			<i style={{ background: lesson.courseData?.courseColor }} aria-hidden="true" />
			<div>
				<h3>
					<Link href={`/courses/${lesson.courseId}`}>{lesson.courseData?.courseTitle}</Link>
				</h3>
				{lesson.lessonTopic && <small>{lesson.lessonTopic}</small>}
				<small>
					{[
						lesson.lessonStatus !== 'VIDEO' && lesson.classroomData && placeName(lesson.classroomData),
						(isToday || isOver || video) && state.text,
					]
						.filter(Boolean)
						.join('. ')}
				</small>
				{state.isOpen && <Attendance lesson={lesson} onCode={onCode} />}
				{video && (
					<Link className="btn" href={isStudent ? video : `/courses/${lesson.courseId}/attendance/${lesson._id}`}>
						{isStudent ? 'Watch the lesson' : 'See who has watched'}
					</Link>
				)}
			</div>
		</li>
	);
}
