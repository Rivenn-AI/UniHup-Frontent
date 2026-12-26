'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { GET_CALENDAR } from '@/apollo/queries';
import { formatDay, formatMonth, formatTime, placeName, plural, videoPath, weekdays } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { CalendarData } from '@/libs/types';
import { Icon, type IconName } from '../common/Icon';
import { Empty, Failed, Loading } from '../common/ui';

interface Entry {
	key: string;
	at: string;
	icon: IconName;
	what: string;
	title: string;
	subject?: string;
	href: string;
}

/** Every entry carries its own date: an assignment appears on the day it was opened and on the day it is due. */
const entriesOf = ({ getLessons, getAssignments, getTests }: CalendarData): Entry[] =>
	[
		...getLessons.list.map((item) => ({
			key: item._id,
			at: item.lessonStartAt,
			icon: 'subjects' as const,
			what: { CANCELED: 'Lesson cancelled', VIDEO: 'Video lesson', SCHEDULED: 'Lesson' }[item.lessonStatus],
			title:
				item.lessonTopic ||
				[
					`Until ${formatTime(item.lessonEndAt)}`,
					item.lessonStatus !== 'VIDEO' && item.classroomData && placeName(item.classroomData),
				]
					.filter(Boolean)
					.join(', '),
			subject: item.courseData?.courseTitle,
			href: videoPath(item) || `/courses/${item.courseId}`,
		})),
		...getAssignments.list.flatMap((item) => {
			const entry = {
				icon: 'assignment' as const,
				title: item.assignmentTitle,
				subject: item.courseData?.courseTitle,
				href: `/courses/${item.courseId}/assignments/${item._id}`,
			};
			return [
				{ ...entry, key: `${item._id}-opened`, at: item.createdAt, what: 'Assignment opened' },
				{ ...entry, key: `${item._id}-due`, at: item.assignmentDeadlineAt, what: 'Assignment due' },
			];
		}),
		...getTests.list.map((item) => ({
			key: item._id,
			at: item.testStartAt,
			icon: 'test' as const,
			what: 'Test opens',
			title: item.testTitle,
			subject: item.courseData?.courseTitle,
			href: `/courses/${item.courseId}/tests/${item._id}`,
		})),
	].sort((a, b) => a.at.localeCompare(b.at));

export function Calendar() {
	const { memberType } = useMember();
	if (memberType !== 'STUDENT' && memberType !== 'TEACHER') {
		return <Empty title="The calendar is for teachers and students" />;
	}
	return <Month />;
}

function Month() {
	const today = new Date(useNow()).toDateString();
	const [chosen, setChosen] = useState<string | null>(null);
	const day = chosen ?? today;
	const first = new Date(new Date(day).getFullYear(), new Date(day).getMonth(), 1);
	const next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
	const { data, error, refetch } = useQuery(GET_CALENDAR, {
		variables: { startAt: first.toISOString(), endAt: next.toISOString() },
	});

	const days = Array.from({ length: new Date(next.getTime() - 1).getDate() }, (_, index) =>
		new Date(first.getFullYear(), first.getMonth(), index + 1).toDateString(),
	);
	const byDay = new Map<string, Entry[]>();
	for (const entry of data ? entriesOf(data) : []) {
		const key = new Date(entry.at).toDateString();
		byDay.set(key, [...(byDay.get(key) ?? []), entry]);
	}
	const entries = byDay.get(day) ?? [];

	/** Another month opens on its first day, this month on today. */
	const move = (months: number) => {
		const target = new Date(first.getFullYear(), first.getMonth() + months, 1);
		const now = new Date(today);
		const isThisMonth = target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
		setChosen(isThisMonth ? null : target.toDateString());
	};

	return (
		<div className="page page--narrow">
			<div className="row row--between">
				<h1>{formatMonth(first)}</h1>
				<div className="month__move">
					<button className="btn" onClick={() => move(-1)}>
						<Icon name="back" size={20} />
						<span className="visually-hidden">Previous month</span>
					</button>
					<button className="btn" onClick={() => move(1)}>
						<Icon name="next" size={20} />
						<span className="visually-hidden">Next month</span>
					</button>
				</div>
			</div>
			<div>
				<div className="month">
					{weekdays.map((name) => (
						<span key={name} className="month__name" aria-hidden="true">
							{name.slice(0, 2)}
						</span>
					))}
					{days.map((key, index) => {
						const list = byDay.get(key) ?? [];
						const label = `${formatDay(key)}${list.length ? `, ${plural(list.length, 'entry', 'entries')}` : ''}`;
						return (
							<button
								key={key}
								className={key === today ? 'is-today' : undefined}
								style={index ? undefined : { gridColumnStart: first.getDay() || 7 }}
								aria-label={label}
								aria-pressed={key === day}
								aria-current={key === today ? 'date' : undefined}
								onClick={() => setChosen(key)}
							>
								{index + 1}
								<span className="month__marks">
									{list.some((item) => item.icon === 'subjects') && <i className="is-lesson" />}
									{list.some((item) => item.icon !== 'subjects') && <i />}
								</span>
							</button>
						);
					})}
				</div>
				<p className="month__key muted">
					<span className="month__marks">
						<i className="is-lesson" />
					</span>
					Lesson
					<span className="month__marks">
						<i />
					</span>
					Assignment or test
				</p>
			</div>
			<section>
				<div className="row row--between">
					<h2>{day === today ? 'Today' : formatDay(day)}</h2>
					{day !== today && (
						<button className="link" onClick={() => setChosen(null)}>
							Go to today
						</button>
					)}
				</div>
				{error && !data ? (
					<Failed error={error} retry={() => void refetch()} />
				) : !data ? (
					<Loading />
				) : entries.length === 0 ? (
					<p className="muted">Nothing on this day.</p>
				) : (
					<ol className="agenda">
						{entries.map((entry) => (
							<li key={entry.key}>
								<Link href={entry.href}>
									<Icon name={entry.icon} />
									<span>
										<strong>{entry.subject}</strong>
										<span>{entry.title}</span>
										<small className="muted">
											{entry.what}, {formatTime(entry.at)}
										</small>
									</span>
								</Link>
							</li>
						))}
					</ol>
				)}
			</section>
		</div>
	);
}
