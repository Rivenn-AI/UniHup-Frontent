'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useState } from 'react';
import { CREATE_ENROLLMENTS, DROP_ENROLLMENT } from '@/apollo/mutations';
import {
	CHECK_ENROLLMENTS,
	GET_COURSES,
	GET_DEPARTMENTS,
	GET_MY_COURSES,
	GET_MY_ENROLLMENTS,
	GET_MY_SCHEDULES,
	GET_STUDENT_DASHBOARD,
} from '@/apollo/queries';
import { formatDateTime, languageNames, periodHint, plural } from '@/libs/config';
import { errorMessage } from '@/libs/errors';
import { confirmAction } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useSemesters } from '@/libs/hooks/useSemesters';
import type { Course, CourseLanguage, Enrollment, Schedule, Semester } from '@/libs/types';
import { SearchBox } from '../common/SearchBox';
import { Empty, Failed, Loading, Pagination } from '../common/ui';
import { CourseRow } from '../course/CourseRow';
import { Timetable } from '../home/Timetable';

const LIMIT = 12;

export function Registration() {
	const { isLoaded, error, refetch, open, upcoming } = useSemesters();
	if (error && !isLoaded) return <Failed error={error} retry={() => void refetch()} />;
	if (!isLoaded) return <Loading />;
	if (open) return <OpenRegistration key={open._id} semester={open} />;
	return (
		<div className="page">
			<h1>Registration</h1>
			<Empty title="Registration is closed">
				<p>
					{upcoming
						? `Registration for ${upcoming.semesterName} opens on ${formatDateTime(upcoming.registrationStartAt)}.`
						: 'Your university has not announced the next registration yet.'}
				</p>
				<Link className="btn" href="/courses">
					See my subjects
				</Link>
			</Empty>
		</div>
	);
}

function OpenRegistration({ semester }: { semester: Semester }) {
	const [filter, setFilter] = useState<{
		page: number;
		text?: string;
		departmentId?: string;
		courseLanguage?: CourseLanguage;
		isAvailable?: boolean;
	}>({ page: 1 });
	// Whole subjects, not ids: a chosen one stays in the list when the filter hides it.
	const [chosen, setChosen] = useState<Course[]>([]);
	const { page, ...search } = filter;
	const change = (patch: Partial<typeof filter>) => setFilter((before) => ({ ...before, page: 1, ...patch }));

	const courses = useQuery(GET_COURSES, {
		variables: {
			input: {
				page,
				limit: LIMIT,
				sort: 'courseTitle',
				direction: 'ASC',
				search: { ...search, semesterId: semester._id },
			},
		},
	});
	const departments = useQuery(GET_DEPARTMENTS, { variables: { input: { page: 1, limit: 100, search: {} } } });
	const enrollments = useQuery(GET_MY_ENROLLMENTS, {
		variables: { input: { page: 1, limit: 50, search: { semesterId: semester._id, enrollmentStatus: 'ENROLLED' } } },
	});
	const registered = enrollments.data?.getMyEnrollments.list ?? [];
	const registeredIds = new Set(registered.map((item) => item.courseId));
	const result = courses.data?.getCourses ?? courses.previousData?.getCourses;

	const toggle = (course: Course) =>
		setChosen((before) =>
			before.some((item) => item._id === course._id)
				? before.filter((item) => item._id !== course._id)
				: [...before, course],
		);

	return (
		<div className="page">
			<h1>Registration for {semester.semesterName}</h1>
			<p className="lead">Open until {formatDateTime(semester.registrationEndAt)}</p>
			<div className="choose">
				<Selection
					semester={semester}
					chosen={chosen}
					registered={registered}
					onRemove={toggle}
					onDone={() => setChosen([])}
				/>
				<div className="choose__list">
					<div className="filters">
						<SearchBox label="Find a subject" onSearch={(text) => change({ text: text || undefined })} />
						<select
							aria-label="Department"
							value={filter.departmentId ?? ''}
							onChange={(event) => change({ departmentId: event.target.value || undefined })}
						>
							<option value="">All departments</option>
							{departments.data?.getDepartments.list.map((item) => (
								<option key={item._id} value={item._id}>
									{item.departmentName}
								</option>
							))}
						</select>
						<select
							aria-label="Language"
							value={filter.courseLanguage ?? ''}
							onChange={(event) => change({ courseLanguage: (event.target.value || undefined) as CourseLanguage })}
						>
							<option value="">All languages</option>
							{Object.entries(languageNames).map(([value, name]) => (
								<option key={value} value={value}>
									{name}
								</option>
							))}
						</select>
						<label className="check">
							<input
								type="checkbox"
								checked={!!filter.isAvailable}
								onChange={(event) => change({ isAvailable: event.target.checked || undefined })}
							/>
							With free seats
						</label>
					</div>
					{courses.error && !result ? (
						<Failed error={courses.error} retry={() => void courses.refetch()} />
					) : !result ? (
						<Loading />
					) : result.list.length === 0 ? (
						<Empty title="No subject matches">
							<p>Change the search or the filters.</p>
						</Empty>
					) : (
						<ul className="courses" aria-busy={courses.loading}>
							{result.list.map((course) => (
								<CatalogItem
									key={course._id}
									course={course}
									isChosen={chosen.some((item) => item._id === course._id)}
									isRegistered={registeredIds.has(course._id)}
									onToggle={() => toggle(course)}
								/>
							))}
						</ul>
					)}
					<Pagination
						page={page}
						limit={LIMIT}
						total={result?.metaCounter?.[0]?.total ?? 0}
						onPage={(next) => setFilter({ ...filter, page: next })}
					/>
				</div>
			</div>
		</div>
	);
}

function CatalogItem({
	course,
	isChosen,
	isRegistered,
	onToggle,
}: {
	course: Course;
	isChosen: boolean;
	isRegistered: boolean;
	onToggle: () => void;
}) {
	const left = Math.max(0, course.courseCapacity - course.courseEnrolled);
	return (
		<CourseRow
			course={course}
			notes={[left ? `${plural(left, 'seat')} left` : 'no seats left']}
			action={
				isRegistered ? (
					<p className="muted">Registered</p>
				) : (
					<button
						className={`btn${isChosen ? ' btn--on' : ''}`}
						aria-pressed={isChosen}
						aria-label={`Choose ${course.courseTitle}`}
						disabled={!isChosen && !course.courseAvailable}
						onClick={onToggle}
					>
						{isChosen ? 'Chosen' : 'Choose'}
					</button>
				)
			}
		/>
	);
}

function Selection({
	semester,
	chosen,
	registered,
	onRemove,
	onDone,
}: {
	semester: Semester;
	chosen: Course[];
	registered: Enrollment[];
	onRemove: (course: Course) => void;
	onDone: () => void;
}) {
	const input = { courseIds: chosen.map((item) => item._id) };
	const check = useQuery(CHECK_ENROLLMENTS, {
		variables: { input },
		skip: !chosen.length,
		fetchPolicy: 'network-only',
	});
	// An enrollment has no teacher or timetable, so the whole subjects are asked too.
	const mine = useQuery(GET_MY_COURSES, {
		variables: { input: { page: 1, limit: 50, search: { semesterId: semester._id } } },
	});
	const registeredCourses = registered.flatMap(
		(item) => mine.data?.getMyCourses.list.find((course) => course._id === item.courseId) ?? [],
	);
	const planned: Schedule[] = [...registeredCourses, ...chosen].flatMap((course) =>
		(course.scheduleList ?? []).map((item) => ({
			...item,
			courseId: course._id,
			courseData: course,
			classroomData: null,
		})),
	);
	const refetchQueries = [
		GET_COURSES,
		GET_MY_ENROLLMENTS,
		GET_MY_COURSES,
		GET_MY_SCHEDULES,
		GET_STUDENT_DASHBOARD,
		CHECK_ENROLLMENTS,
	];
	const [create] = useMutation(CREATE_ENROLLMENTS);
	const [drop] = useMutation(DROP_ENROLLMENT);
	const { busy, run } = useAction();

	const result = chosen.length ? check.data?.checkEnrollments : undefined;
	const taken = registered.reduce((sum, item) => sum + item.enrollmentCredits, 0);
	const total = taken + chosen.reduce((sum, item) => sum + item.courseCredits, 0);
	const general = result?.issues.filter((issue) => !issue.courseId) ?? [];
	const isReady = !!result && !check.loading && !check.error && result.issues.length === 0;

	const register = async () => {
		const sure = await confirmAction({
			title: `Register for ${plural(chosen.length, 'subject')}?`,
			body: `${chosen.map((item) => item.courseTitle).join(', ')}. That makes ${plural(total, 'credit')} in ${semester.semesterName}.`,
			action: 'Register',
		});
		if (sure && (await run(() => create({ variables: { input }, refetchQueries }), 'Registered'))) onDone();
	};
	const leave = async (item: Enrollment) => {
		const title = item.courseData?.courseTitle ?? 'this subject';
		const sure = await confirmAction({
			title: `Drop ${title}?`,
			body: 'Your seat becomes free at once and someone else may take it.',
			action: 'Drop subject',
			danger: true,
		});
		if (sure) await run(() => drop({ variables: { courseId: item.courseId }, refetchQueries }), `Dropped ${title}`);
	};

	return (
		<>
			<section className="added">
				<h2>Your subjects</h2>
				{chosen.length === 0 && registered.length === 0 && (
					<p className="muted">Choose a subject. It appears here and in the timetable.</p>
				)}
				<ul className="courses">
					{chosen.map((course) => (
						<CourseRow
							key={course._id}
							course={course}
							action={
								<button className="btn" aria-label={`Remove ${course.courseTitle}`} onClick={() => onRemove(course)}>
									Remove
								</button>
							}
						>
							{result?.issues
								.filter((issue) => issue.courseId === course._id)
								.map((issue) => (
									<p key={issue.message} className="error">
										{issue.message}
									</p>
								))}
						</CourseRow>
					))}
					{registered.map((item) => {
						const course = registeredCourses.find(({ _id }) => _id === item.courseId) ?? item.courseData;
						if (!course) return null;
						return (
							<CourseRow
								key={item._id}
								course={course}
								notes={['registered']}
								action={
									<button
										className="btn"
										aria-label={`Drop ${course.courseTitle}`}
										disabled={busy}
										onClick={() => void leave(item)}
									>
										Drop
									</button>
								}
							/>
						);
					})}
				</ul>
			</section>
			<aside className="selection" aria-label="Credits and timetable">
				<div className="row row--between">
					<h2>
						{plural(total, 'credit')}, {plural(chosen.length + registered.length, 'subject')}
					</h2>
					{result && (
						<p className="muted">
							You need {result.minCredits} to {result.maxCredits}.
						</p>
					)}
				</div>
				<Timetable schedules={planned} isSmall />
				<p className="muted">{periodHint}</p>
				{chosen.length > 0 && (
					<>
						<div aria-live="polite">
							{general.map((issue) => (
								<p key={issue.message} className="error">
									{issue.message}
								</p>
							))}
							{check.error && <p className="error">{errorMessage(check.error)}</p>}
						</div>
						<button className="btn btn--primary btn--wide" disabled={busy || !isReady} onClick={() => void register()}>
							Register for {plural(chosen.length, 'subject')}
						</button>
					</>
				)}
			</aside>
		</>
	);
}
