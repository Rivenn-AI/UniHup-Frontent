'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { FINALIZE_ATTENDANCE, UPDATE_ATTENDANCE, UPDATE_LESSON } from '@/apollo/mutations';
import { GET_COURSE_ATTENDANCE, GET_LESSON_ATTENDANCE, GET_LESSONS } from '@/apollo/queries';
import {
	ATTENDANCE_OPEN_MINUTES,
	attendanceNames,
	formatDay,
	formatTime,
	isWaiting,
	VIDEO_PASS_PERCENT,
	videoPath,
} from '@/libs/config';
import { confirmAction, toast } from '@/libs/feedback';
import { useAction } from '@/libs/hooks/useAction';
import { useCourse } from '@/libs/hooks/useCourse';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { useNow } from '@/libs/hooks/useNow';
import type { AttendanceStatus, LessonStudent } from '@/libs/types';
import { Avatar } from '../common/Avatar';
import { Dialog } from '../common/Dialog';
import { EntityForm } from '../common/EntityForm';
import { Empty, Failed, Loading } from '../common/ui';
import { VideoLessonDialog } from '../learning/VideoLesson';

const statuses: AttendanceStatus[] = ['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'];
const methodNames = { QR: 'by code', NFC: 'by card', MANUAL: 'by hand', VIDEO: 'by video' };

/** Live list of one lesson: it asks the server every 4 seconds while attendance is open. */
export function LessonRoster() {
	const { lessonId } = useParams<{ lessonId: string }>();
	const { memberType } = useMember();
	const isTeacher = memberType === 'TEACHER';
	const isAdmin = memberType === 'UNIVERSITY_ADMIN';
	const { course } = useCourse();
	const now = useNow(10_000);
	const [isOpen, setOpen] = useState(true);
	const [isAdding, setAdding] = useState(false);
	const [excused, setExcused] = useState<LessonStudent | null>(null);
	const { data, error, refetch } = useQuery(GET_LESSON_ATTENDANCE, {
		variables: { lessonId },
		skip: !isTeacher && !isAdmin,
		pollInterval: isOpen ? 4_000 : 0,
	});
	const refetchQueries = [GET_LESSON_ATTENDANCE, GET_LESSONS, GET_COURSE_ATTENDANCE];
	const [update] = useMutation(UPDATE_ATTENDANCE, { refetchQueries, awaitRefetchQueries: true });
	const [finalize] = useMutation(FINALIZE_ATTENDANCE, {
		refetchQueries: [GET_LESSON_ATTENDANCE, GET_LESSONS, GET_COURSE_ATTENDANCE],
	});
	const [updateLesson] = useMutation(UPDATE_LESSON, { refetchQueries: [GET_LESSONS] });
	const { busy, run } = useAction();
	const result = data?.getLessonAttendance;
	const images = useImages(result?.students.map((item) => item.memberImage) ?? []);
	// Students watch a video lesson at any time until attendance is closed.
	const isLive =
		!!result && (result.isOpen || (result.lesson.lessonStatus === 'VIDEO' && !result.lesson.lessonFinalizedAt));
	if (result && isLive !== isOpen) setOpen(isLive);

	if (!isTeacher && !isAdmin) return <Empty title="Only the teacher can open this page" />;
	if (error && !result) return <Failed error={error} retry={() => void refetch()} />;
	if (!result) return <Loading />;

	const { lesson, students, total, checkedIn } = result;
	const start = new Date(lesson.lessonStartAt).getTime();
	const isHeld = lesson.lessonStatus !== 'CANCELED';
	const isVideo = lesson.lessonStatus === 'VIDEO';
	const isActive = course.courseStatus === 'ACTIVE' && isHeld && !lesson.lessonFinalizedAt;
	// An administrator corrects marks after the teacher has closed attendance.
	const canMark = (isAdmin ? isHeld : isActive) && (isVideo || now >= start - ATTENDANCE_OPEN_MINUTES * 60_000);
	const canAddVideo =
		isTeacher && course.courseStatus === 'ACTIVE' && !isVideo && !lesson.lessonFinalizedAt && checkedIn === 0;
	const video = videoPath(lesson);

	/** After closing, a teacher may only accept or refuse the document of a student who was absent. */
	const canChange = (student: LessonStudent, status: AttendanceStatus) => {
		if (canMark) return true;
		const missed: (AttendanceStatus | null)[] = ['ABSENT', 'EXCUSED'];
		const isClosed = course.courseStatus === 'ACTIVE' && !!lesson.lessonFinalizedAt;
		return isTeacher && isClosed && missed.includes(student.attendanceStatus) && missed.includes(status);
	};
	const mark = async (student: LessonStudent, attendanceStatus: AttendanceStatus, attendanceReason?: string) =>
		await update({
			variables: { input: { lessonId, memberId: student.memberId, attendanceStatus, attendanceReason } },
		});
	const close = async () => {
		const unmarked = students.filter((item) => !item.attendanceStatus).length;
		const sure = await confirmAction({
			title: 'Close attendance for this lesson?',
			body: `${unmarked ? `${unmarked} ${isVideo ? 'who have not watched enough' : 'without a mark'} become absent. ` : ''}Students see the result. After that you can still excuse an absence, but only an administrator can change the rest.`,
			action: 'Close attendance',
		});
		if (sure) await run(() => finalize({ variables: { lessonId } }), 'Attendance closed');
	};

	return (
		<>
			<p>
				{isAdmin ? (
					<Link href={`/manage/courses/${course._id}`}>{course.courseTitle}</Link>
				) : (
					<Link href={`/courses/${course._id}/attendance`}>Lessons</Link>
				)}
			</p>
			<div className="row row--between">
				<h2>
					{formatDay(lesson.lessonStartAt)}, {formatTime(lesson.lessonStartAt)} to {formatTime(lesson.lessonEndAt)}
				</h2>
				<div className="row">
					{canAddVideo && (
						<button className="btn" onClick={() => setAdding(true)}>
							Hold it by video
						</button>
					)}
					{isTeacher && canMark && now >= start && (
						<button className="btn btn--primary" disabled={busy} onClick={() => void close()}>
							Close attendance
						</button>
					)}
				</div>
			</div>
			{isTeacher && course.courseStatus === 'ACTIVE' && (
				<form
					className="row topic"
					onSubmit={(event) => {
						event.preventDefault();
						const lessonTopic = String(new FormData(event.currentTarget).get('topic')).trim();
						if (lessonTopic) {
							void run(() => updateLesson({ variables: { input: { _id: lessonId, lessonTopic } } }), 'Topic saved');
						}
					}}
				>
					<input
						name="topic"
						aria-label="Topic of the lesson"
						placeholder="Topic of the lesson"
						maxLength={200}
						defaultValue={lesson.lessonTopic ?? ''}
						required
					/>
					<button className="btn" disabled={busy}>
						Save topic
					</button>
				</form>
			)}
			<p className="result" role="status">
				<strong>{checkedIn}</strong>
				<span>
					of {total} {isVideo ? 'watched the lesson' : 'here'}
				</span>
			</p>
			{lesson.lessonStatus === 'CANCELED' && <p>This lesson is cancelled.</p>}
			{isVideo && (
				<p>
					This lesson is held by video. A student who watches {VIDEO_PASS_PERCENT}% of it is marked present.{' '}
					{video && isTeacher && <Link href={video}>Open the video</Link>}
				</p>
			)}
			{lesson.lessonFinalizedAt && (
				<p>
					Attendance is closed.{' '}
					{isAdmin
						? 'You can still correct it.'
						: 'You can still excuse an absence. An administrator can correct the rest.'}
				</p>
			)}
			{isActive && !canMark && (
				<p>Attendance opens at {formatTime(new Date(start - ATTENDANCE_OPEN_MINUTES * 60_000))}.</p>
			)}
			{students.length > 0 && (
				<table className="register">
					<thead>
						<tr>
							<th>Student</th>
							{statuses.map((status) => (
								<th key={status}>{attendanceNames[status]}</th>
							))}
						</tr>
					</thead>
					<tbody>
						{students.map((student) => {
							const waits = isWaiting(student);
							const shown = waits ? 'EXCUSED' : student.attendanceStatus;
							return (
								<tr key={student.memberId}>
									<td>
										<div className="register__name">
											<Avatar name={student.memberFullName} src={images.get(student.memberImage)} />
											<div>
												<strong>{student.memberFullName}</strong>
												<small>
													{student.memberNo}
													{student.checkedInAt &&
														`, ${formatTime(student.checkedInAt)} ${student.attendanceMethod ? methodNames[student.attendanceMethod] : ''}`}
													{student.watchedPercent != null && `, watched ${student.watchedPercent}%`}
													{student.attendanceReason && `, ${student.attendanceReason}`}
												</small>
												{waits && (
													<p>
														<span className="mark mark--waiting">Waiting for the document</span>
														{canChange(student, 'EXCUSED') && (
															<button
																className="link"
																disabled={busy}
																onClick={() =>
																	void run(
																		() => mark(student, 'EXCUSED', student.attendanceReason ?? undefined),
																		'Marked as excused',
																	)
																}
															>
																Document seen
															</button>
														)}
													</p>
												)}
											</div>
										</div>
									</td>
									{statuses.map((status) => (
										<td
											key={status}
											className={shown === status ? `is-${waits ? 'waiting' : status.toLowerCase()}` : undefined}
										>
											<label>
												<input
													type="radio"
													name={student.memberId}
													aria-label={`${attendanceNames[status]}, ${student.memberFullName}`}
													checked={shown === status}
													disabled={busy || !canChange(student, status)}
													onChange={() => {
														if (status === 'EXCUSED') setExcused(student);
														else void run(() => mark(student, status));
													}}
												/>
											</label>
										</td>
									))}
								</tr>
							);
						})}
					</tbody>
				</table>
			)}
			{students.length === 0 && <p className="muted">Nobody has registered for this subject.</p>}
			{isAdding && <VideoLessonDialog courseId={course._id} lesson={lesson} onClose={() => setAdding(false)} />}
			{excused && (
				<Dialog title={`Excuse ${excused.memberFullName}`} onClose={() => setExcused(null)}>
					<EntityForm
						fields={[
							{
								name: 'reason',
								label: 'Reason',
								hint: 'For example: ill, or called by the university office',
								maxLength: 300,
							},
							{
								name: 'document',
								label: 'Document',
								type: 'select',
								options: [
									{ value: 'WAITING', label: 'Not seen yet, counts as absent' },
									{ value: 'SEEN', label: 'Seen, excuse the student' },
								],
							},
						]}
						values={{ reason: excused.attendanceReason, document: 'WAITING' }}
						action="Save"
						onSubmit={async ({ reason, document }) => {
							const isSeen = document === 'SEEN';
							await mark(excused, isSeen ? 'EXCUSED' : 'ABSENT', String(reason));
							toast(isSeen ? 'Marked as excused' : 'Waiting for the document');
							setExcused(null);
						}}
					/>
				</Dialog>
			)}
		</>
	);
}
