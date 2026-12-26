'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
	CREATE_ENROLLMENT_BY_ADMIN,
	CREATE_SCHEDULE,
	REMOVE_COURSE,
	REMOVE_ENROLLMENT_BY_ADMIN,
	REMOVE_SCHEDULE,
	UPDATE_COURSE_BY_ADMIN,
	UPDATE_COURSE_TEACHER,
	UPDATE_LESSON_BY_ADMIN,
	UPDATE_SCHEDULE,
} from '@/apollo/mutations';
import { GET_COURSE, GET_COURSE_ENROLLMENTS, GET_COURSE_SCHEDULES, GET_LESSONS } from '@/apollo/queries';
import { ATTENDANCE_OPEN_MINUTES, weekdays, formatDay, formatTime, placeName } from '@/libs/config';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { CourseContext, useCourse } from '@/libs/hooks/useCourse';
import { useNow } from '@/libs/hooks/useNow';
import type { Lesson, MemberEnrollment, Schedule } from '@/libs/types';
import { Dialog } from '../common/Dialog';
import { EntityForm, type FormField } from '../common/EntityForm';
import { EntitySelect } from '../common/EntitySelect';
import { Failed, Loading, Pagination } from '../common/ui';
import { GradeBook } from '../teaching/GradeBook';
import { WaitingMark } from '../teaching/LessonList';
import { courseFields, courseStatusNames } from './Courses';
import { Gate } from './Gate';
import { classrooms, students, teachers } from './sources';

const LIMIT = 20;
type Open = 'details' | 'teacher' | 'schedule' | 'student' | Schedule | null;

/** Loads the subject and shares it with the pages inside. */
export function CourseScope({ children }: { children: React.ReactNode }) {
	const { courseId } = useParams<{ courseId: string }>();
	return (
		<Gate need="MANAGE_ACADEMICS">
			<Scope courseId={courseId}>{children}</Scope>
		</Gate>
	);
}
function Scope({ courseId, children }: { courseId: string; children: React.ReactNode }) {
	const { data, error, refetch } = useQuery(GET_COURSE, { variables: { id: courseId } });
	if (error && !data) return <Failed error={error} retry={() => void refetch()} />;
	if (!data) return <Loading />;
	return (
		<CourseContext value={{ course: data.getCourse, isInside: false }}>
			<div className="page">{children}</div>
		</CourseContext>
	);
}

export function CourseManager() {
	const router = useRouter();
	const { course } = useCourse();
	const [open, setOpen] = useState<Open>(null);
	const refetchQueries = [GET_COURSE, GET_COURSE_SCHEDULES, GET_LESSONS, GET_COURSE_ENROLLMENTS];
	const [update] = useMutation(UPDATE_COURSE_BY_ADMIN, { refetchQueries });
	const [updateTeacher] = useMutation(UPDATE_COURSE_TEACHER, { refetchQueries });
	const [createSchedule] = useMutation(CREATE_SCHEDULE, { refetchQueries });
	const [updateSchedule] = useMutation(UPDATE_SCHEDULE, { refetchQueries });
	const [enroll] = useMutation(CREATE_ENROLLMENT_BY_ADMIN, { refetchQueries });
	const [removeCourse] = useMutation(REMOVE_COURSE, {
		update: (cache) => cache.evict({ id: 'ROOT_QUERY', fieldName: 'getCourses' }),
	});
	const { busy, run } = useAction();
	const isActive = course.courseStatus === 'ACTIVE';

	const remove = async () => {
		const sure = await confirmAction({
			title: `Remove ${course.courseTitle}?`,
			body: 'A subject that already has students cannot be removed.',
			action: 'Remove section',
			danger: true,
		});
		if (sure && (await run(() => removeCourse({ variables: { id: course._id } }), 'Removed'))) {
			router.replace('/manage/courses');
		}
	};
	const finish = (text: string) => {
		toast(text);
		setOpen(null);
	};

	const scheduleFields: FormField[] = [
		{
			name: 'scheduleDay',
			label: 'Day',
			type: 'select',
			options: weekdays.map((label, index) => ({ value: String(index + 1), label })),
		},
		{ name: 'scheduleStart', label: 'Starts', type: 'time' },
		{ name: 'scheduleEnd', label: 'Ends', type: 'time' },
		{
			name: 'classroomId',
			label: 'Classroom',
			render: (props) => <EntitySelect {...props} source={classrooms} currentLabel="Current classroom" />,
		},
	];
	const schedule = open && typeof open === 'object' ? open : undefined;

	return (
		<>
			<p>
				<Link href="/manage/courses">Subjects</Link>
			</p>
			<div className="row row--between">
				<div>
					<h1>{course.courseTitle}</h1>
					<p className="lead">
						{course.courseCode}, section {course.courseSection}. {course.semesterData?.semesterName}.{' '}
						{courseStatusNames[course.courseStatus]}.
					</p>
				</div>
				{isActive && (
					<div className="row">
						<button className="btn" onClick={() => setOpen('details')}>
							Edit
						</button>
						<button className="btn" onClick={() => setOpen('teacher')}>
							Change teacher
						</button>
						<button className="btn" disabled={busy} onClick={() => void remove()}>
							Remove
						</button>
					</div>
				)}
			</div>
			<p>
				Teacher: {course.teacherData?.memberFullName ?? 'not assigned'}. {course.courseEnrolled} of{' '}
				{course.courseCapacity} places taken.
			</p>
			<Schedules canEdit={isActive} onAdd={() => setOpen('schedule')} onEdit={setOpen} />
			<Students canEdit={isActive} onAdd={() => setOpen('student')} />
			<Lessons canEdit={isActive} />
			<section>
				<GradeBook />
			</section>

			{open === 'details' && (
				<Dialog title="Edit the section" onClose={() => setOpen(null)}>
					<EntityForm
						fields={courseFields}
						values={{
							courseSection: course.courseSection,
							courseLanguage: course.courseLanguage,
							courseCapacity: course.courseCapacity,
						}}
						action="Save changes"
						onSubmit={async (values) => {
							await update({ variables: { input: { _id: course._id, ...values } } });
							finish('Changes saved');
						}}
					/>
				</Dialog>
			)}
			{open === 'teacher' && (
				<Dialog title="Change teacher" onClose={() => setOpen(null)}>
					<EntityForm
						fields={[
							{
								name: 'teacherId',
								label: 'Teacher',
								render: (props) => (
									<EntitySelect {...props} source={teachers} currentLabel={course.teacherData?.memberFullName} />
								),
							},
						]}
						values={{ teacherId: course.teacherId }}
						action="Change teacher"
						onSubmit={async (values) => {
							await updateTeacher({ variables: { input: { courseId: course._id, ...values } } });
							finish('Teacher changed');
						}}
					/>
				</Dialog>
			)}
			{(open === 'schedule' || schedule) && (
				<Dialog title={schedule ? 'Edit weekly lesson' : 'Add weekly lesson'} onClose={() => setOpen(null)}>
					<EntityForm
						fields={scheduleFields}
						values={
							schedule && {
								scheduleDay: schedule.scheduleDay,
								scheduleStart: schedule.scheduleStart,
								scheduleEnd: schedule.scheduleEnd,
								classroomId: schedule.classroomData?._id,
							}
						}
						action={schedule ? 'Save changes' : 'Add weekly lesson'}
						onSubmit={async (values) => {
							const input = { ...values, scheduleDay: Number(values.scheduleDay) };
							if (schedule) await updateSchedule({ variables: { input: { _id: schedule._id, ...input } } });
							else await createSchedule({ variables: { input: { courseId: course._id, ...input } } });
							finish('Timetable saved');
						}}
					/>
				</Dialog>
			)}
			{open === 'student' && (
				<Dialog title="Add student" onClose={() => setOpen(null)}>
					<EntityForm
						fields={[
							{
								name: 'memberId',
								label: 'Student',
								render: (props) => <EntitySelect {...props} source={students} />,
							},
						]}
						action="Add student"
						onSubmit={async ({ memberId }) => {
							await enroll({ variables: { input: { courseId: course._id, memberId: String(memberId) } } });
							finish('Student added');
						}}
					/>
				</Dialog>
			)}
		</>
	);
}

function Schedules({
	canEdit,
	onAdd,
	onEdit,
}: {
	canEdit: boolean;
	onAdd: () => void;
	onEdit: (schedule: Schedule) => void;
}) {
	const { course } = useCourse();
	const { data, error, refetch } = useQuery(GET_COURSE_SCHEDULES, { variables: { courseId: course._id } });
	const [remove] = useMutation(REMOVE_SCHEDULE, { refetchQueries: [GET_COURSE, GET_COURSE_SCHEDULES, GET_LESSONS] });
	const { busy, run } = useAction();
	const list = data?.getCourseSchedules;
	const drop = async (item: Schedule) => {
		const sure = await confirmAction({
			title: `Remove the ${weekdays[item.scheduleDay - 1]} lesson?`,
			body: 'All its lessons that have not started yet disappear from the timetable.',
			action: 'Remove lesson',
			danger: true,
		});
		if (sure) await run(() => remove({ variables: { id: item._id } }), 'Removed');
	};
	return (
		<section>
			<div className="row row--between">
				<h2>Every week</h2>
				{canEdit && (
					<button className="btn" onClick={onAdd}>
						Add weekly lesson
					</button>
				)}
			</div>
			{error && !list ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !list ? (
				<Loading />
			) : list.length === 0 ? (
				<p className="muted">No weekly lessons yet.</p>
			) : (
				<ul className="items">
					{list.map((item) => (
						<li key={item._id}>
							<div>
								<h3>
									{weekdays[item.scheduleDay - 1]}, {item.scheduleStart} to {item.scheduleEnd}
								</h3>
								<p className="muted">{item.classroomData && placeName(item.classroomData)}</p>
							</div>
							{canEdit && (
								<div className="row">
									<button className="link" onClick={() => onEdit(item)}>
										Edit
									</button>
									<button className="link" disabled={busy} onClick={() => void drop(item)}>
										Remove
									</button>
								</div>
							)}
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

function Students({ canEdit, onAdd }: { canEdit: boolean; onAdd: () => void }) {
	const { course } = useCourse();
	const [page, setPage] = useState(1);
	const enrollmentStatus = course.courseStatus === 'ACTIVE' ? ('ENROLLED' as const) : undefined;
	const { data, error, refetch } = useQuery(GET_COURSE_ENROLLMENTS, {
		variables: { input: { page, limit: LIMIT, search: { courseId: course._id, enrollmentStatus } } },
	});
	const [remove] = useMutation(REMOVE_ENROLLMENT_BY_ADMIN, { refetchQueries: [GET_COURSE, GET_COURSE_ENROLLMENTS] });
	const { busy, run } = useAction();
	const result = data?.getEnrollmentsByAdmin;
	const drop = async (item: MemberEnrollment) => {
		const sure = await confirmAction({
			title: `Take ${item.memberData?.memberFullName} out of the subject?`,
			body: 'They lose access to its materials, tests and messages.',
			action: 'Remove student',
			danger: true,
		});
		if (!sure) return;
		await run(() => remove({ variables: { input: { memberId: item.memberId, courseId: course._id } } }), 'Removed');
	};
	return (
		<section>
			<div className="row row--between">
				<h2>Students</h2>
				{canEdit && (
					<button className="btn" onClick={onAdd}>
						Add student
					</button>
				)}
			</div>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<p className="muted">Nobody has registered yet.</p>
			) : (
				<ul className="items">
					{result.list.map((item) => (
						<li key={item._id}>
							<div>
								<h3>{item.memberData?.memberFullName}</h3>
								<p className="muted">{item.memberData?.memberNo}</p>
							</div>
							{canEdit && (
								<button
									className="link"
									disabled={busy}
									onClick={() => void drop(item)}
									aria-label={`Remove ${item.memberData?.memberFullName}`}
								>
									Remove
								</button>
							)}
						</li>
					))}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
		</section>
	);
}

function Lessons({ canEdit }: { canEdit: boolean }) {
	const { course } = useCourse();
	const now = useNow();
	const [page, setPage] = useState(1);
	const [moved, setMoved] = useState<Lesson | null>(null);
	const { data, error, refetch } = useQuery(GET_LESSONS, {
		variables: { input: { page, limit: LIMIT, direction: 'ASC', search: { courseId: course._id } } },
	});
	const [update] = useMutation(UPDATE_LESSON_BY_ADMIN, { refetchQueries: [GET_LESSONS] });
	const { busy, run } = useAction();
	const result = data?.getLessons;

	const setStatus = async (item: Lesson, lessonStatus: Lesson['lessonStatus']) => {
		const isCancel = lessonStatus === 'CANCELED';
		const sure =
			!isCancel ||
			(await confirmAction({
				title: 'Cancel this lesson?',
				body: `${formatDay(item.lessonStartAt)}, ${formatTime(item.lessonStartAt)}. You can bring it back until it starts.`,
				action: 'Cancel lesson',
			}));
		if (!sure) return;
		await run(
			() => update({ variables: { input: { _id: item._id, lessonStatus } } }),
			isCancel ? 'Lesson cancelled' : 'Lesson is back',
		);
	};

	return (
		<section>
			<h2>All lessons</h2>
			{error && !result ? (
				<Failed error={error} retry={() => void refetch()} />
			) : !result ? (
				<Loading />
			) : result.list.length === 0 ? (
				<p className="muted">Lessons appear after you add a weekly lesson.</p>
			) : (
				<ul className="items">
					{result.list.map((item) => {
						const isAhead = new Date(item.lessonStartAt).getTime() - now > ATTENDANCE_OPEN_MINUTES * 60_000;
						const isCanceled = item.lessonStatus === 'CANCELED';
						const isVideo = item.lessonStatus === 'VIDEO';
						return (
							<li key={item._id}>
								<div>
									<h3>
										{formatDay(item.lessonStartAt)}, {formatTime(item.lessonStartAt)} to {formatTime(item.lessonEndAt)}
									</h3>
									<p className="muted">
										{[
											isCanceled && 'Cancelled',
											isVideo && 'Video lesson',
											!isVideo && item.classroomData && placeName(item.classroomData),
											item.lessonTopic,
										]
											.filter(Boolean)
											.join(', ')}
									</p>
								</div>
								{(isVideo || (!isAhead && !isCanceled)) && (
									<div className="row">
										<WaitingMark count={item.lessonWaiting} />
										<Link href={`/manage/courses/${course._id}/lessons/${item._id}`}>Attendance</Link>
									</div>
								)}
								{canEdit && isAhead && !isVideo && (
									<div className="row">
										{!isCanceled && (
											<button className="link" onClick={() => setMoved(item)}>
												Move
											</button>
										)}
										<button
											className="link"
											disabled={busy}
											onClick={() => void setStatus(item, isCanceled ? 'SCHEDULED' : 'CANCELED')}
										>
											{isCanceled ? 'Bring back' : 'Cancel lesson'}
										</button>
									</div>
								)}
							</li>
						);
					})}
				</ul>
			)}
			<Pagination page={page} limit={LIMIT} total={result?.metaCounter?.[0]?.total ?? 0} onPage={setPage} />
			{moved && (
				<Dialog title="Move the lesson" onClose={() => setMoved(null)}>
					<EntityForm
						fields={[
							{ name: 'lessonStartAt', label: 'Starts', type: 'datetime' },
							{ name: 'lessonEndAt', label: 'Ends', type: 'datetime' },
							{
								name: 'classroomId',
								label: 'Classroom',
								render: (props) => (
									<EntitySelect
										{...props}
										source={classrooms}
										currentLabel={moved.classroomData ? placeName(moved.classroomData) : undefined}
									/>
								),
							},
						]}
						values={{
							lessonStartAt: moved.lessonStartAt,
							lessonEndAt: moved.lessonEndAt,
							classroomId: moved.classroomData?._id,
						}}
						action="Move lesson"
						onSubmit={async (values) => {
							await update({ variables: { input: { _id: moved._id, ...values } } });
							toast('Lesson moved');
							setMoved(null);
						}}
					/>
				</Dialog>
			)}
		</section>
	);
}
