export type MemberType = 'SUPER_ADMIN' | 'UNIVERSITY_ADMIN' | 'TEACHER' | 'STUDENT';
export type CourseStatus = 'ACTIVE' | 'COMPLETED' | 'DELETE';
export type CourseLanguage = 'UZBEK' | 'ENGLISH' | 'RUSSIAN' | 'KOREAN';
export type ProgramDegree = 'BACHELOR' | 'MASTER' | 'DOCTOR';
export type EnrollmentStatus = 'ENROLLED' | 'DROPPED' | 'COMPLETED' | 'FAILED';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
export type NotificationType =
	| 'ENROLLMENT'
	| 'SCHEDULE'
	| 'MATERIAL'
	| 'ASSIGNMENT'
	| 'ASSIGNMENT_DEADLINE'
	| 'SUBMISSION'
	| 'TEST'
	| 'MESSAGE'
	| 'ATTENDANCE'
	| 'GRADE';

export interface Page<Item> {
	list: Item[];
	metaCounter: { total: number }[] | null;
}
export interface PageInput {
	page: number;
	limit: number;
	direction?: 'ASC' | 'DESC';
	sort?: string;
}

export interface UniversityProfile {
	universityName: string;
	universityCode: string;
}

export type MemberStatus = 'ACTIVE' | 'BLOCK' | 'DELETE';
export type MemberPermission =
	| 'MANAGE_SETTINGS'
	| 'MANAGE_STRUCTURE'
	| 'MANAGE_ACADEMICS'
	| 'MANAGE_DEVICES'
	| 'MANAGE_MEMBERS'
	| 'VIEW_REPORTS'
	| 'VIEW_AUDIT_LOGS';

export interface Member {
	_id: string;
	memberType: MemberType;
	memberImage: string;
	memberPermissions: MemberPermission[];
	memberNo: string;
	memberFullName: string;
	memberEmail: string | null;
	memberPhone: string | null;
	memberPasswordTemp: boolean;
	memberPrivacy: { showImage: boolean; showProgram: boolean } | null;
	lastLoginAt: string | null;
}

export interface Semester {
	_id: string;
	/** Empty in semesters made before they had a year and a term. */
	semesterYear: number | null;
	semesterTerm: 'SPRING' | 'FALL' | null;
	semesterName: string;
	semesterStartDate: string;
	semesterEndDate: string;
	registrationStartAt: string;
	registrationEndAt: string;
}
export interface Department {
	_id: string;
	departmentName: string;
}

export interface CourseSummary {
	_id: string;
	courseCode: string;
	courseTitle: string;
	courseColor: string;
}
export interface CourseSchedule {
	_id: string;
	scheduleDay: number;
	scheduleStart: string;
	scheduleEnd: string;
	classroomName: string | null;
	classroomBuilding: string | null;
}
export interface Course extends CourseSummary {
	subjectId: string;
	teacherId: string;
	courseStatus: CourseStatus;
	courseSection: string;
	courseDesc: string | null;
	courseCredits: number;
	courseLanguage: CourseLanguage;
	courseCapacity: number;
	courseEnrolled: number;
	courseAvailable: boolean | null;
	teacherData: { _id: string; memberFullName: string; memberEmail: string | null; memberPhone: string | null } | null;
	departmentData: Department | null;
	semesterData: Semester | null;
	scheduleList: CourseSchedule[] | null;
}
export interface CourseSyllabus {
	introduction: string | null;
	objectives: string[] | null;
	weeklyPlan: { week: number; topic: string; desc: string | null }[] | null;
	tools: string[] | null;
	textbooks: string[] | null;
	assessmentCriteria: string | null;
	examInfo: string | null;
	policies: string | null;
}
export interface CourseGrading {
	assignment: number;
	test: number;
	attendance: number;
	exam: number;
}
export interface CourseDetail extends Course {
	courseSyllabus: CourseSyllabus | null;
	courseGrading: CourseGrading;
}

export interface Classroom {
	_id: string;
	classroomName: string;
	classroomBuilding: string | null;
}
export interface Schedule {
	_id: string;
	courseId: string;
	scheduleDay: number;
	scheduleStart: string;
	scheduleEnd: string;
	courseData: CourseSummary | null;
	classroomData: Classroom | null;
}
export interface Lesson {
	_id: string;
	courseId: string;
	lessonStatus: 'SCHEDULED' | 'CANCELED' | 'VIDEO';
	lessonStartAt: string;
	lessonEndAt: string;
	lessonTopic: string | null;
	lessonFinalizedAt: string | null;
	/** The material to watch when the lesson is held by video. */
	lessonVideoId: string | null;
	/** How much of it this student has watched. Null for teachers. */
	lessonWatchedPercent: number | null;
	/** Absences that wait for a document. Null for students. */
	lessonWaiting: number | null;
	courseData: CourseSummary | null;
	classroomData: Classroom | null;
}

export interface Enrollment {
	_id: string;
	courseId: string;
	enrollmentStatus: EnrollmentStatus;
	enrollmentCredits: number;
	enrollmentScore: number | null;
	courseData: CourseSummary | null;
	semesterData: { _id: string; semesterName: string } | null;
}
export interface EnrollmentCheck {
	totalCredits: number;
	minCredits: number;
	maxCredits: number;
	issues: { courseId: string | null; message: string }[];
}
export interface Participant {
	_id: string;
	memberFullName: string;
	memberNo: string | null;
	memberImage: string | null;
	departmentName: string | null;
	programName: string | null;
}

export interface Attendance {
	_id: string;
	attendanceStatus: AttendanceStatus;
	attendanceReason: string | null;
	checkedInAt: string | null;
	lessonData: { _id: string; lessonStartAt: string; lessonEndAt: string; lessonTopic: string | null } | null;
}
export interface AttendanceStatistics {
	courseData: CourseSummary | null;
	present: number;
	late: number;
	absent: number;
	excused: number;
	percent: number | null;
}
export interface Grade {
	courseId: string;
	gradeStatus: 'DRAFT' | 'PUBLISHED';
	assignmentScore: number | null;
	testScore: number | null;
	attendanceScore: number | null;
	examScore: number | null;
	totalScore: number | null;
	gradeLetter: string | null;
	gradePassed: boolean | null;
	publishedAt: string | null;
	courseData: CourseSummary | null;
}
export interface StudentDashboard {
	enrolledCredits: number;
	completedCredits: number;
	requiredCredits: number | null;
	progressPercent: number | null;
	averageScore: number | null;
	attendancePercent: number | null;
}
export interface AcademicRecord {
	records: Enrollment[];
	completedCredits: number;
	averageScore: number | null;
}

export interface Notification {
	_id: string;
	notificationType: NotificationType;
	notificationStatus: 'WAIT' | 'READ';
	notificationTitle: string;
	notificationDesc: string | null;
	notificationRefId: string | null;
	courseId: string | null;
	createdAt: string;
	courseData: CourseSummary | null;
}

/* Learning */
export type FileGroup = 'PROFILE' | 'MATERIAL' | 'ASSIGNMENT' | 'SUBMISSION' | 'MESSAGE';
export interface FileSummary {
	fileId: string;
	fileName: string;
	fileType: string;
	fileSize: number;
}
export interface FileUrl {
	fileId: string | null;
	url: string;
}
export interface MemberSummary {
	_id: string;
	memberNo: string;
	memberFullName: string;
	memberImage: string;
}
export interface MaterialWatch {
	watchedPercent: number;
	/** Seconds of the video. */
	watchedParts: { from: number; to: number }[];
	isComplete: boolean;
}
export interface Material {
	_id: string;
	courseId: string;
	/** Set when the video takes the place of a lesson. */
	lessonId: string | null;
	materialSeconds: number | null;
	lessonData: Pick<Lesson, '_id' | 'lessonStartAt' | 'lessonFinalizedAt'> | null;
	materialType: 'DOCUMENT' | 'VIDEO' | 'LINK';
	materialTitle: string;
	materialDesc: string | null;
	materialWeek: number | null;
	materialFile: FileSummary | null;
	materialLink: string | null;
	materialDownloadable: boolean;
	materialViews: number;
	materialDownloads: number;
	createdAt: string;
	isViewed: boolean | null;
}
export type SubmissionType = 'PDF' | 'DOC' | 'VIDEO' | 'LINK' | 'TEXT';
export type SubmissionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'LATE' | 'REVIEWED' | 'GRADED';
export interface Assignment {
	_id: string;
	courseId: string;
	assignmentTitle: string;
	assignmentDesc: string;
	assignmentRequirements: string | null;
	assignmentTypes: SubmissionType[];
	assignmentFiles: FileSummary[];
	assignmentDeadlineAt: string;
	assignmentMaxScore: number;
	assignmentLateAllowed: boolean;
	assignmentReplaceAllowed: boolean;
	assignmentSubmissions: number;
	isViewed: boolean | null;
	mySubmissionStatus: SubmissionStatus | null;
	mySubmissionScore: number | null;
}
/** What a month of the calendar needs. */
export interface CalendarData {
	getLessons: Page<
		Pick<
			Lesson,
			| '_id'
			| 'courseId'
			| 'lessonStatus'
			| 'lessonStartAt'
			| 'lessonEndAt'
			| 'lessonTopic'
			| 'lessonVideoId'
			| 'courseData'
			| 'classroomData'
		>
	>;
	getAssignments: Page<
		Pick<Assignment, '_id' | 'courseId' | 'assignmentTitle' | 'assignmentDeadlineAt'> & {
			createdAt: string;
			courseData: CourseSummary | null;
		}
	>;
	getTests: Page<Pick<Test, '_id' | 'courseId' | 'testTitle' | 'testStartAt'> & { courseData: CourseSummary | null }>;
}
export interface MyDaysData {
	getLessons: Page<Lesson>;
	getAssignments: Page<
		Pick<Assignment, '_id' | 'courseId' | 'assignmentTitle' | 'assignmentDeadlineAt' | 'mySubmissionStatus'> & {
			courseData: CourseSummary | null;
		}
	>;
}
export interface Todo {
	_id: string;
	todoStatus: 'ACTIVE' | 'DONE';
	todoTitle: string;
}
export interface Submission {
	_id: string | null;
	memberId: string;
	submissionStatus: SubmissionStatus;
	submissionText: string | null;
	submissionLinks: string[] | null;
	submissionFiles: FileSummary[] | null;
	submissionScore: number | null;
	submissionFeedback: string | null;
	submittedAt: string | null;
	memberData: MemberSummary | null;
}
export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
export type TestResultMode = 'IMMEDIATELY' | 'AFTER_END' | 'MANUAL';
export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'GRADED';
/** Work a teacher has not graded yet, with the place it belongs to. */
export interface NewSubmission extends Submission {
	courseId: string;
	assignmentData: Pick<Assignment, '_id' | 'assignmentTitle' | 'assignmentMaxScore'> | null;
	courseData: CourseSummary | null;
}
export interface Test {
	_id: string;
	courseId: string;
	testStatus: 'DRAFT' | 'PUBLISHED' | 'DELETE';
	testTitle: string;
	testDesc: string | null;
	testStartAt: string;
	testEndAt: string;
	testDuration: number;
	testPassingScore: number;
	testMaxScore: number;
	testResultMode: TestResultMode;
	testResultsPublished: boolean;
	testAttempts: number;
	myAttemptStatus: AttemptStatus | null;
}
export interface QuestionInput {
	questionType: QuestionType;
	questionText: string;
	questionOptions: string[];
	questionCorrect: number[];
	questionAnswers: string[];
	questionScore: number;
}
export interface TestQuestion extends QuestionInput {
	_id: string;
}
export interface TestDetail extends Test {
	testQuestions: TestQuestion[];
}
export interface AttemptAnswer {
	questionId: string;
	answerOptions: number[] | null;
	answerText: string | null;
	answerScore: number | null;
	answerCorrect: boolean | null;
}
export interface TestAttempt {
	_id: string;
	testId: string;
	attemptStatus: AttemptStatus;
	attemptAnswers: AttemptAnswer[];
	attemptScore: number | null;
	attemptFeedback: string | null;
	attemptPassed: boolean | null;
	submittedAt: string | null;
	remainingSeconds: number | null;
	attemptQuestions: Omit<TestQuestion, 'questionCorrect' | 'questionAnswers'>[] | null;
	memberData: MemberSummary | null;
}
export interface Message {
	_id: string;
	senderId: string;
	messageText: string | null;
	messageFiles: FileSummary[];
	createdAt: string;
	readAt: string | null;
	courseData: CourseSummary | null;
}
export interface Conversation {
	memberData: { _id: string; memberFullName: string; memberImage: string | null };
	lastMessage: { _id: string; senderId: string; messageText: string | null; createdAt: string };
	unreadCount: number;
}
export interface CourseCounters {
	unreadMaterials: number;
	unreadAssignments: number;
	availableTests: number;
	unreadMessages: number;
}

/* Teaching */
export interface LessonStudent {
	memberId: string;
	memberNo: string;
	memberFullName: string;
	memberImage: string;
	attendanceStatus: AttendanceStatus | null;
	attendanceMethod: 'QR' | 'NFC' | 'MANUAL' | 'VIDEO' | null;
	attendanceReason: string | null;
	checkedInAt: string | null;
	/** Only in a video lesson. */
	watchedPercent: number | null;
}
export interface LessonAttendance {
	lesson: Omit<Lesson, 'courseData' | 'classroomData' | 'lessonWaiting' | 'lessonWatchedPercent'>;
	isOpen: boolean;
	total: number;
	checkedIn: number;
	students: LessonStudent[];
}
export interface StudentStatistics extends Omit<AttendanceStatistics, 'courseData'> {
	memberData: MemberSummary | null;
}
export interface StudentGrade extends Omit<Grade, 'courseData'> {
	memberId: string;
	memberData: MemberSummary | null;
}
export interface AuditLog {
	_id: string;
	auditAction: string;
	auditGroup: string;
	auditBefore: string | null;
	auditAfter: string | null;
	auditIp: string | null;
	createdAt: string;
	actorData: { _id: string; memberFullName: string; memberNo: string } | null;
}

/* Administration */
export interface TemporaryPassword {
	memberNo: string;
	temporaryPassword: string;
	expiresAt: string;
}
export interface University extends UniversityProfile {
	_id: string;
	universityStatus: 'ACTIVE' | 'SUSPEND' | 'DELETE';
	universityStudents: number | null;
	universityAddress: string | null;
	universityEmail: string | null;
	universityPhone: string | null;
	universityTimezone: string;
	universitySubjectColors: string[];
	universityPolicy: {
		minCredits: number;
		maxCredits: number;
		allowRetake: boolean;
		showStudentNo: boolean;
		readOnDownload: boolean;
		lateAfterMinutes: number;
		passingScore: number | null;
	};
	universityContract: { startedAt: string; endedAt: string; maxStudents: number };
}
export interface Faculty {
	_id: string;
	facultyName: string;
	facultyCode: string;
	facultyDesc: string | null;
	facultyDepartments: number;
}
export interface DepartmentDetail extends Department {
	facultyId: string;
	departmentCode: string;
	departmentDesc: string | null;
	departmentPrograms: number;
	facultyData: { _id: string; facultyName: string } | null;
}
export interface Program {
	_id: string;
	departmentId: string;
	programName: string;
	programCode: string;
	programDesc: string | null;
	programDegree: ProgramDegree;
	programCredits: number;
	departmentData: Department | null;
}
export interface Subject {
	_id: string;
	departmentId: string;
	subjectCode: string;
	subjectName: string;
	subjectDesc: string | null;
	subjectCredits: number;
	subjectCourses: number;
	departmentData: Department | null;
	prerequisiteData: { _id: string; subjectCode: string; subjectName: string }[] | null;
}
export interface ClassroomDetail extends Classroom {
	classroomCapacity: number;
	classroomDevices: number;
}
export interface MemberRow extends MemberSummary {
	memberType: MemberType;
	memberStatus: MemberStatus;
	memberEmail: string | null;
	memberPhone: string | null;
	memberBirthDate: string | null;
	/** Too many wrong attempts, or too long without a visit. */
	memberCodeExpired: boolean | null;
	memberPermissions: MemberPermission[];
	departmentId: string | null;
	programId: string | null;
	lastLoginAt: string | null;
}
export interface Device {
	_id: string;
	classroomId: string;
	deviceStatus: 'PENDING' | 'ACTIVE' | 'BLOCK' | 'DELETE';
	deviceName: string;
	deviceSerial: string;
	lastSeenAt: string | null;
	classroomData: Classroom | null;
}
export interface DeviceActivation {
	deviceId: string;
	activationCode: string;
	expiresAt: string;
}
export interface MemberEnrollment extends Enrollment {
	memberId: string;
	memberData: MemberSummary | null;
}
export interface UniversityReport {
	semesterData: { _id: string; semesterName: string } | null;
	students: number;
	teachers: number;
	courses: number;
	departments: { departmentName: string; students: number; teachers: number; courses: number }[];
}
export interface PlatformReport {
	activeUniversities: number;
	suspendedUniversities: number;
	expiringContracts: number;
	students: number;
	teachers: number;
	administrators: number;
}

/* Classroom scanner */
export interface DeviceState {
	deviceName: string;
	classroomName: string;
	lessons: { _id: string; lessonStartAt: string; lessonEndAt: string }[];
}
export interface CheckInResult {
	memberFullName: string;
	memberImage: string;
	courseTitle: string;
	attendanceStatus: AttendanceStatus;
	checkedInAt: string;
	isRepeated: boolean;
}
