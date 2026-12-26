'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import { colorStyle, FIRST_PERIOD_HOUR, LAST_PERIOD, placeName, weekdays } from '@/libs/config';
import { useNow } from '@/libs/hooks/useNow';
import type { Schedule } from '@/libs/types';

const minutes = (clock: string) => {
	const [hour, minute] = clock.split(':').map(Number);
	return hour * 60 + minute;
};

/** The small timetable always shows a normal working day, so it does not jump when the first subject is added. */
const smallDay = [FIRST_PERIOD_HOUR * 60, (FIRST_PERIOD_HOUR + LAST_PERIOD) * 60];

/** Period number, or the clock before the first period and after the last one. */
const periodOf = (hour: number) => {
	const period = hour - FIRST_PERIOD_HOUR + 1;
	return period >= 1 && period <= LAST_PERIOD ? period : `${hour}:00`;
};

const isClash = (a: Schedule, b: Schedule) =>
	a.scheduleDay === b.scheduleDay && a.scheduleStart < b.scheduleEnd && b.scheduleStart < a.scheduleEnd;

/**
 * A week to scale: the height of a class is its length. On phones it becomes a list by day.
 * The small one stays a grid everywhere, and puts classes at the same time side by side.
 */
export function Timetable({ schedules, isSmall }: { schedules: Schedule[]; isSmall?: boolean }) {
	const now = new Date(useNow());
	const today = now.getDay() || 7;
	const nowMinutes = now.getHours() * 60 + now.getMinutes();

	const usual = isSmall ? smallDay : [];
	const first = Math.floor(Math.min(...usual, ...schedules.map((item) => minutes(item.scheduleStart))) / 60);
	const last = Math.ceil(Math.max(...usual, ...schedules.map((item) => minutes(item.scheduleEnd))) / 60);
	const lastDay = Math.max(isSmall ? 6 : 5, ...schedules.map((item) => item.scheduleDay));
	const hours = Array.from({ length: last - first }, (_, index) => first + index);
	const days = weekdays.slice(0, lastDay).map((name, index) => ({
		name,
		number: index + 1,
		items: schedules
			.filter((item) => item.scheduleDay === index + 1)
			.sort((a, b) => a.scheduleStart.localeCompare(b.scheduleStart)),
	}));
	const offset = (value: number) => (value - first * 60) / 60;
	const isNowVisible = nowMinutes >= first * 60 && nowMinutes <= last * 60;

	return (
		<div
			className={`week${isSmall ? ' week--small' : ''}`}
			style={{ '--hours': hours.length, '--days': days.length } as CSSProperties}
		>
			<div className="week__hours" aria-hidden="true">
				{hours.map((hour) => (
					<span key={hour}>{isSmall ? periodOf(hour) : `${hour}:00`}</span>
				))}
			</div>
			{days.map((day) => (
				<section
					key={day.name}
					className={`week__day${!isSmall && day.number === today ? ' is-today' : ''}${day.items.length ? '' : ' is-free'}`}
				>
					<h3>
						{isSmall ? day.name.slice(0, 3) : day.name}
						{!isSmall && day.number === today && <span className="visually-hidden"> (today)</span>}
					</h3>
					<div className="week__track">
						{day.items.map((item, index) => {
							const start = offset(minutes(item.scheduleStart));
							const length = offset(minutes(item.scheduleEnd)) - start;
							const style = {
								'--start': start,
								'--length': length,
								...colorStyle(item.courseData?.courseColor),
							} as CSSProperties;
							if (isSmall) {
								const isLater = day.items.slice(0, index).some((other) => isClash(other, item));
								const isEarlier = day.items.slice(index + 1).some((other) => isClash(other, item));
								const place = isLater ? ' is-right' : isEarlier ? ' is-left' : '';
								return (
									<div key={item._id} className={`week__class${place}`} style={style}>
										<strong>{item.courseData?.courseTitle}</strong>
										<span className="visually-hidden">
											{item.scheduleStart} to {item.scheduleEnd}
										</span>
									</div>
								);
							}
							return (
								<Link key={item._id} href={`/courses/${item.courseId}`} className="week__class" style={style}>
									<strong>{item.courseData?.courseTitle}</strong>
									<span>
										{item.scheduleStart} to {item.scheduleEnd}
									</span>
									{item.classroomData && <span>{placeName(item.classroomData)}</span>}
								</Link>
							);
						})}
						{!isSmall && day.number === today && isNowVisible && (
							<i className="week__now" style={{ '--start': offset(nowMinutes) } as CSSProperties} aria-hidden="true" />
						)}
					</div>
				</section>
			))}
		</div>
	);
}
