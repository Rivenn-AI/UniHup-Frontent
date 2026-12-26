import type {
	AttendanceStatus,
	CourseLanguage,
	CourseSchedule,
	EnrollmentStatus,
	Lesson,
	MemberPermission,
	MemberType,
	Notification,
	ProgramDegree,
	QuestionType,
	SubmissionStatus,
	SubmissionType,
	TestResultMode,
} from './types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3011';

/** The API opens attendance this long before a lesson starts. */
export const ATTENDANCE_OPEN_MINUTES = 10;

/** A student who watched this much of a video lesson attended it. The API counts and decides. */
export const VIDEO_PASS_PERCENT = 90;

export const passwordRule = {
	pattern: '(?=.*\\p{L})(?=.*\\d).{10,64}',
	hint: '10 to 64 characters, with a letter and a digit',
};

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const languageNames: Record<CourseLanguage, string> = {
	UZBEK: 'Uzbek',
	ENGLISH: 'English',
	RUSSIAN: 'Russian',
	KOREAN: 'Korean',
};
export const memberTypeNames: Record<MemberType, string> = {
	SUPER_ADMIN: 'Platform owner',
	UNIVERSITY_ADMIN: 'Administrator',
	TEACHER: 'Teacher',
	STUDENT: 'Student',
};
export const degreeNames: Record<ProgramDegree, string> = { BACHELOR: 'Bachelor', MASTER: 'Master', DOCTOR: 'Doctor' };

/** The API accepts short codes only. */
export const CODE_PATTERN = '[A-Za-z0-9\\-]{1,20}';
export const enrollmentNames: Record<EnrollmentStatus, string> = {
	ENROLLED: 'Studying now',
	COMPLETED: 'Completed',
	FAILED: 'Not passed',
	DROPPED: 'Dropped',
};
export const attendanceNames: Record<AttendanceStatus, string> = {
	PRESENT: 'Present',
	LATE: 'Late',
	ABSENT: 'Absent',
	EXCUSED: 'Excused',
};
type Mark = { attendanceStatus: AttendanceStatus | null; attendanceReason: string | null };
/** An absence with a reason counts as an absence until somebody has seen the document. */
export const isWaiting = (item: Mark) => item.attendanceStatus === 'ABSENT' && !!item.attendanceReason;
export const submissionStatusNames: Record<SubmissionStatus, string> = {
	NOT_STARTED: 'Not started',
	IN_PROGRESS: 'Draft',
	SUBMITTED: 'Submitted',
	LATE: 'Submitted late',
	REVIEWED: 'Reviewed',
	GRADED: 'Graded',
};
export const submissionTypeNames: Record<SubmissionType, string> = {
	PDF: 'PDF',
	DOC: 'Word document',
	VIDEO: 'MP4 video',
	LINK: 'Link',
	TEXT: 'Text',
};
export const submissionExtensions: Partial<Record<SubmissionType, string[]>> = {
	PDF: ['.pdf'],
	DOC: ['.doc', '.docx'],
	VIDEO: ['.mp4'],
};
export const questionTypeNames: Record<QuestionType, string> = {
	SINGLE_CHOICE: 'One correct answer',
	MULTIPLE_CHOICE: 'Several correct answers',
	TRUE_FALSE: 'True or false',
	SHORT_ANSWER: 'Short answer',
	ESSAY: 'Essay',
};
export const resultModeNames: Record<TestResultMode, string> = {
	IMMEDIATELY: 'As soon as a student finishes',
	AFTER_END: 'When the test closes for everyone',
	MANUAL: 'When I publish them',
};
export const permissionNames: Record<MemberPermission, string> = {
	MANAGE_SETTINGS: 'University settings',
	MANAGE_STRUCTURE: 'Faculties, departments and programs',
	MANAGE_ACADEMICS: 'Semesters, subjects, courses and grades',
	MANAGE_DEVICES: 'Classroom scanners',
	MANAGE_MEMBERS: 'Teachers and students',
	VIEW_REPORTS: 'Reports',
	VIEW_AUDIT_LOGS: 'Change history',
};

/** Where a notification leads. */
export const notificationPath = (item: Notification, isStudent: boolean) => {
	const { notificationType: type, notificationRefId: id, courseId } = item;
	if (type === 'MESSAGE') return id && `/messages/${id}`;
	if (!courseId) return null;
	const root = `/courses/${courseId}`;
	if (type === 'GRADE') return `${root}/grades`;
	if (type === 'ATTENDANCE') return isStudent || !id ? `${root}/attendance` : `${root}/attendance/${id}`;
	if (type === 'MATERIAL') return id ? `${root}/materials/${id}` : `${root}/materials`;
	if (type === 'TEST') return id ? `${root}/tests/${id}` : `${root}/tests`;
	if (type === 'ASSIGNMENT' || type === 'ASSIGNMENT_DEADLINE' || type === 'SUBMISSION') {
		return id ? `${root}/assignments/${id}` : `${root}/assignments`;
	}
	return root;
};

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const month = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' });
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

export const formatDate = (value: string | Date) => date.format(new Date(value));
export const formatDay = (value: string | Date) => dayName.format(new Date(value));
export const formatMonth = (value: Date) => month.format(value);
export const formatTime = (value: string | Date) => time.format(new Date(value));
export const formatDateTime = (value: string | Date) => `${formatDate(value)}, ${formatTime(value)}`;
/** "25 min" or "2 h 5 min". A started minute counts. */
export const durationText = (ms: number) => {
	const minutes = Math.max(1, Math.ceil(ms / 60_000));
	const hours = Math.floor(minutes / 60);
	return [hours && `${hours} h`, minutes % 60 && `${minutes % 60} min`].filter(Boolean).join(' ');
};
/** Counts calendar days, so a deadline tomorrow morning is "tomorrow" and not "in 0 days". */
export const dueText = (value: string, now: number) => {
	const midnight = (at: string | number) => new Date(at).setHours(0, 0, 0, 0);
	const days = Math.round((midnight(value) - midnight(now)) / 86_400_000);
	if (days > 1) return `Due in ${days} days`;
	return `Due ${days ? 'tomorrow' : 'today'} at ${formatTime(value)}`;
};
/** Semester dates are plain days (2026-03-02): read them as local days, not as UTC midnight. */
export const formatPlainDate = (value: string) => formatDate(`${value.slice(0, 10)}T00:00:00`);

export const formatNumber = (value?: number | null) =>
	value == null ? 'None yet' : String(Math.round(value * 10) / 10);
export const formatPercent = (value?: number | null) => (value == null ? 'None yet' : `${formatNumber(value)}%`);
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The page where a lesson held by video is watched. */
export const videoPath = (lesson: Pick<Lesson, 'courseId' | 'lessonVideoId'>) =>
	lesson.lessonVideoId && `/courses/${lesson.courseId}/materials/${lesson.lessonVideoId}`;

export const placeName = (place: { classroomName?: string | null; classroomBuilding?: string | null }) =>
	[place.classroomBuilding, place.classroomName].filter(Boolean).join(', ');
/** Lessons are counted in hours: period 1 is 9:00 to 10:00, period 12 is 20:00 to 21:00. */
export const FIRST_PERIOD_HOUR = 9;
export const LAST_PERIOD = 12;
export const periodHint = 'Thu 1,2 means Thursday, periods 1 and 2. Period 1 starts at 9:00, each lasts an hour.';
/** "Thu 1,2,3". A lesson outside the periods shows its clock time. */
export const periodText = (item: Pick<CourseSchedule, 'scheduleDay' | 'scheduleStart' | 'scheduleEnd'>) => {
	const day = weekdays[item.scheduleDay - 1].slice(0, 3);
	const hours = (clock: string) => {
		const [hour, minute] = clock.split(':').map(Number);
		return hour + minute / 60;
	};
	const first = Math.floor(hours(item.scheduleStart)) - FIRST_PERIOD_HOUR + 1;
	const last = Math.ceil(hours(item.scheduleEnd)) - FIRST_PERIOD_HOUR;
	if (first < 1 || last > LAST_PERIOD) return `${day} ${item.scheduleStart} to ${item.scheduleEnd}`;
	return `${day} ${Array.from({ length: last - first + 1 }, (_, index) => first + index).join(',')}`;
};

/** Universities set their own five colours, so the text on them is chosen by brightness. */
const textOn = (color: string) => {
	const [red, green, blue] = [1, 3, 5].map((at) => {
		const part = parseInt(color.slice(at, at + 2), 16) / 255;
		return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? '#000000' : '#ffffff';
};

/** The colour of a subject and a text that can be read on it. */
export const colorStyle = (color?: string) => (color ? { background: color, color: textOn(color) } : undefined);
