import { gql, type TypedDocumentNode } from '@apollo/client';
import type {
	AcademicRecord,
	Assignment,
	CalendarData,
	MyDaysData,
	Attendance,
	AttemptStatus,
	AttendanceStatistics,
	AuditLog,
	ClassroomDetail,
	Conversation,
	Course,
	CourseCounters,
	CourseDetail,
	CourseLanguage,
	DepartmentDetail,
	Device,
	Enrollment,
	EnrollmentCheck,
	EnrollmentStatus,
	Faculty,
	FileUrl,
	Grade,
	Lesson,
	LessonAttendance,
	Material,
	MaterialWatch,
	Member,
	MemberEnrollment,
	MemberRow,
	MemberStatus,
	MemberType,
	Message,
	NewSubmission,
	Notification,
	Page,
	PageInput,
	Participant,
	PlatformReport,
	Program,
	Schedule,
	Semester,
	StudentDashboard,
	StudentGrade,
	StudentStatistics,
	Subject,
	Submission,
	SubmissionStatus,
	Test,
	TestAttempt,
	TestDetail,
	Todo,
	University,
	UniversityProfile,
	UniversityReport,
} from '@/libs/types';

type Doc<Name extends string, Result, Vars extends Record<string, unknown> = Record<string, never>> = TypedDocumentNode<
	Record<Name, Result>,
	Vars
>;
type ListDoc<Name extends string, Item, Extra = unknown> = Doc<Name, Page<Item>, { input: PageInput & Extra }>;

const TOTAL = `metaCounter { total }`;
const COURSE_SUMMARY = `courseData { _id courseCode courseTitle courseColor }`;
const SEMESTER = `_id semesterYear semesterTerm semesterName semesterStartDate semesterEndDate registrationStartAt registrationEndAt`;
const COURSE = `_id courseCode courseTitle courseColor subjectId teacherId courseStatus courseSection courseDesc
	courseCredits courseLanguage courseCapacity courseEnrolled courseAvailable
	teacherData { _id memberFullName memberEmail memberPhone }
	departmentData { _id departmentName }
	semesterData { ${SEMESTER} }
	scheduleList { _id scheduleDay scheduleStart scheduleEnd classroomName classroomBuilding }`;
const CLASSROOM = `classroomData { _id classroomName classroomBuilding }`;
const ENROLLMENT = `_id courseId enrollmentStatus enrollmentCredits enrollmentScore ${COURSE_SUMMARY}
	semesterData { _id semesterName }`;

/* Member */
export const GET_UNIVERSITY_PROFILES: Doc<'getUniversityProfiles', UniversityProfile[]> = gql`
	query {
		getUniversityProfiles {
			universityName
			universityCode
		}
	}
`;
export const GET_MY_PROFILE: Doc<'getMyProfile', Member> = gql`
	query {
		getMyProfile {
			_id
			memberType
			memberNo
			memberFullName
			memberImage
			memberEmail
			memberPhone
			memberPermissions
			memberPasswordTemp
			lastLoginAt
			memberPrivacy {
				showImage
				showProgram
			}
		}
	}
`;

/* Semester and subjects */
export const GET_SEMESTERS: ListDoc<'getSemesters', Semester> = gql`
	query ($input: SemestersInquiry!) { getSemesters(input: $input) { list { ${SEMESTER} } ${TOTAL} } }
`;
export const GET_DEPARTMENTS: ListDoc<
	'getDepartments',
	DepartmentDetail,
	{ search: { facultyId?: string; text?: string } }
> = gql`
	query ($input: DepartmentsInquiry!) { getDepartments(input: $input) {
		list {
			_id facultyId departmentName departmentCode departmentDesc departmentPrograms
			facultyData { _id facultyName }
		}
		${TOTAL}
	} }
`;
interface CourseSearch {
	semesterId?: string;
	departmentId?: string;
	courseLanguage?: CourseLanguage;
	isAvailable?: boolean;
	text?: string;
}
export const GET_COURSES: ListDoc<'getCourses', Course, { search: CourseSearch }> = gql`
	query ($input: CoursesInquiry!) { getCourses(input: $input) { list { ${COURSE} } ${TOTAL} } }
`;
export const GET_MY_COURSES: ListDoc<'getMyCourses', Course, { search: CourseSearch }> = gql`
	query ($input: CoursesInquiry!) { getMyCourses(input: $input) { list { ${COURSE} } ${TOTAL} } }
`;
export const GET_COURSE: Doc<'getCourse', CourseDetail, { id: string }> = gql`
	query ($id: String!) { getCourse(courseId: $id) {
		${COURSE}
		courseGrading { assignment test attendance exam }
		courseSyllabus {
			introduction objectives tools textbooks assessmentCriteria examInfo policies
			weeklyPlan { week topic desc }
		}
	} }
`;
export const GET_PARTICIPANTS: ListDoc<'getCourseParticipants', Participant, { courseId: string; text?: string }> = gql`
	query ($input: ParticipantsInquiry!) { getCourseParticipants(input: $input) {
		list { _id memberFullName memberNo memberImage departmentName programName } ${TOTAL}
	} }
`;

/* Registration */
export const CHECK_ENROLLMENTS: Doc<'checkEnrollments', EnrollmentCheck, { input: { courseIds: string[] } }> = gql`
	query ($input: EnrollmentsInput!) {
		checkEnrollments(input: $input) {
			totalCredits
			minCredits
			maxCredits
			issues {
				courseId
				message
			}
		}
	}
`;
export const GET_MY_ENROLLMENTS: ListDoc<
	'getMyEnrollments',
	Enrollment,
	{ search: { semesterId?: string; courseId?: string; enrollmentStatus?: EnrollmentStatus } }
> = gql`
	query ($input: EnrollmentsInquiry!) { getMyEnrollments(input: $input) { list { ${ENROLLMENT} } ${TOTAL} } }
`;

/* Timetable */
export const GET_MY_SCHEDULES: Doc<'getMySchedules', Schedule[], { semesterId: string }> = gql`
	query ($semesterId: String!) { getMySchedules(semesterId: $semesterId) {
		_id courseId scheduleDay scheduleStart scheduleEnd ${COURSE_SUMMARY} ${CLASSROOM}
	} }
`;
export const GET_LESSONS: ListDoc<
	'getLessons',
	Lesson,
	{ search: { courseId?: string; startAt?: string; endAt?: string } }
> = gql`
	query ($input: LessonsInquiry!) { getLessons(input: $input) {
		list {
			_id courseId lessonStatus lessonStartAt lessonEndAt lessonTopic lessonFinalizedAt lessonVideoId lessonWatchedPercent lessonWaiting ${COURSE_SUMMARY} ${CLASSROOM}
		}
		${TOTAL}
	} }
`;

/* Attendance, grades, record */
export const GET_ATTENDANCE_QR: Doc<'getAttendanceQr', { qrToken: string; expiresAt: string }, { lessonId: string }> =
	gql`
		query ($lessonId: String!) {
			getAttendanceQr(lessonId: $lessonId) {
				qrToken
				expiresAt
			}
		}
	`;
export const GET_MY_ATTENDANCES: ListDoc<'getMyAttendances', Attendance, { search: { courseId?: string } }> = gql`
	query ($input: AttendancesInquiry!) { getMyAttendances(input: $input) {
		list {
			_id attendanceStatus attendanceReason checkedInAt
			lessonData { _id lessonStartAt lessonEndAt lessonTopic }
		}
		${TOTAL}
	} }
`;
export const GET_MY_ATTENDANCE_STATISTICS: Doc<'getMyAttendanceStatistics', AttendanceStatistics[]> = gql`
	query { getMyAttendanceStatistics { ${COURSE_SUMMARY} present late absent excused percent } }
`;
export const GET_MY_GRADES: Doc<'getMyGrades', Grade[]> = gql`
	query { getMyGrades {
		courseId gradeStatus assignmentScore testScore attendanceScore examScore totalScore gradeLetter gradePassed
		publishedAt ${COURSE_SUMMARY}
	} }
`;
export const GET_STUDENT_DASHBOARD: Doc<'getStudentDashboard', StudentDashboard> = gql`
	query {
		getStudentDashboard {
			enrolledCredits
			completedCredits
			requiredCredits
			progressPercent
			averageScore
			attendancePercent
		}
	}
`;
export const GET_MY_RECORD: Doc<'getMyAcademicRecord', AcademicRecord> = gql`
	query { getMyAcademicRecord { records { ${ENROLLMENT} } completedCredits averageScore } }
`;

/* Notifications */
export const GET_NOTIFICATIONS: ListDoc<
	'getMyNotifications',
	Notification,
	{ search: { notificationStatus?: 'WAIT' | 'READ' } }
> = gql`
	query ($input: NotificationsInquiry!) { getMyNotifications(input: $input) {
		list {
			_id notificationType notificationStatus notificationTitle notificationDesc notificationRefId courseId createdAt ${COURSE_SUMMARY}
		}
		${TOTAL}
	} }
`;
export const GET_UNREAD_COUNT: Doc<'getUnreadNotificationCount', number> = gql`
	query UnreadCount {
		getUnreadNotificationCount
	}
`;

/* Files */
const FILE = `fileId fileName fileType fileSize`;
export const GET_IMAGE_URLS: Doc<'getImageUrls', FileUrl[], { ids: string[] }> = gql`
	query ($ids: [String!]!) {
		getImageUrls(fileIds: $ids) {
			fileId
			url
		}
	}
`;
export const GET_MATERIAL_URL: Doc<'getMaterialUrl', FileUrl, { input: { materialId: string; isDownload: boolean } }> =
	gql`
		query ($input: MaterialUrlInput!) {
			getMaterialUrl(input: $input) {
				fileId
				url
			}
		}
	`;
export const GET_ASSIGNMENT_FILE_URL: Doc<
	'getAssignmentFileUrl',
	FileUrl,
	{ input: { assignmentId: string; fileId: string } }
> = gql`
	query ($input: AssignmentFileInput!) {
		getAssignmentFileUrl(input: $input) {
			fileId
			url
		}
	}
`;
export const GET_SUBMISSION_FILE_URL: Doc<
	'getSubmissionFileUrl',
	FileUrl,
	{ input: { submissionId: string; fileId: string } }
> = gql`
	query ($input: SubmissionFileInput!) {
		getSubmissionFileUrl(input: $input) {
			fileId
			url
		}
	}
`;
export const GET_MESSAGE_FILE_URL: Doc<'getMessageFileUrl', FileUrl, { input: { messageId: string; fileId: string } }> =
	gql`
		query ($input: MessageFileInput!) {
			getMessageFileUrl(input: $input) {
				fileId
				url
			}
		}
	`;

/* Learning */
export const GET_COURSE_COUNTERS: Doc<'getCourseCounters', CourseCounters, { courseId: string }> = gql`
	query ($courseId: String!) {
		getCourseCounters(courseId: $courseId) {
			unreadMaterials
			unreadAssignments
			availableTests
			unreadMessages
		}
	}
`;
const MATERIAL = `_id courseId lessonId materialSeconds lessonData { _id lessonStartAt lessonFinalizedAt } materialType materialTitle materialDesc materialWeek materialFile { ${FILE} } materialLink
	materialDownloadable materialViews materialDownloads createdAt`;
export const GET_MATERIALS: ListDoc<'getMaterials', Material, { search: { courseId: string; text?: string } }> = gql`
	query ($input: MaterialsInquiry!) { getMaterials(input: $input) { list { ${MATERIAL} isViewed } ${TOTAL} } }
`;
export const GET_MATERIAL: Doc<
	'getMaterial',
	Omit<Material, 'isViewed'> & { materialWatch: MaterialWatch | null },
	{ id: string }
> = gql`
	query ($id: String!) { getMaterial(materialId: $id) { ${MATERIAL} materialWatch { watchedPercent watchedParts { from to } isComplete } } }
`;
const ASSIGNMENT = `_id courseId assignmentTitle assignmentDesc assignmentRequirements assignmentTypes
	assignmentFiles { ${FILE} } assignmentDeadlineAt assignmentMaxScore assignmentLateAllowed assignmentReplaceAllowed
	assignmentSubmissions isViewed mySubmissionStatus mySubmissionScore`;
export const GET_ASSIGNMENTS: ListDoc<'getAssignments', Assignment, { courseId: string }> = gql`
	query ($input: AssignmentsInquiry!) { getAssignments(input: $input) { list { ${ASSIGNMENT} } ${TOTAL} } }
`;
export const GET_ASSIGNMENT: Doc<'getAssignment', Assignment, { id: string }> = gql`
	query ($id: String!) { getAssignment(assignmentId: $id) { ${ASSIGNMENT} } }
`;
const SUBMISSION = `_id memberId submissionStatus submissionText submissionLinks submissionFiles { ${FILE} }
	submissionScore submissionFeedback submittedAt`;
const MEMBER_SUMMARY = `memberData { _id memberNo memberFullName memberImage }`;
export const GET_MY_SUBMISSION: Doc<'getMySubmission', Omit<Submission, 'memberData'>, { id: string }> = gql`
	query ($id: String!) { getMySubmission(assignmentId: $id) { ${SUBMISSION} } }
`;
export const GET_SUBMISSIONS: ListDoc<
	'getSubmissions',
	Submission,
	{ search: { assignmentId: string; submissionStatus?: SubmissionStatus } }
> = gql`
	query ($input: SubmissionsInquiry!) { getSubmissions(input: $input) {
		list { ${SUBMISSION} ${MEMBER_SUMMARY} } ${TOTAL}
	} }
`;
export const GET_NEW_SUBMISSIONS: ListDoc<'getNewSubmissions', NewSubmission> = gql`
	query ($input: NewSubmissionsInquiry!) { getNewSubmissions(input: $input) {
		list {
			${SUBMISSION} courseId assignmentData { _id assignmentTitle assignmentMaxScore } ${COURSE_SUMMARY} ${MEMBER_SUMMARY}
		}
		${TOTAL}
	} }
`;
export const GET_NEW_SUBMISSION_COUNT: Doc<'getNewSubmissionCount', number> = gql`
	query NewSubmissionCount {
		getNewSubmissionCount
	}
`;
const TEST = `_id courseId testStatus testTitle testDesc testStartAt testEndAt testDuration testPassingScore testMaxScore
	testResultMode testResultsPublished testAttempts myAttemptStatus`;
export const GET_TESTS: ListDoc<'getTests', Test, { courseId: string }> = gql`
	query ($input: TestsInquiry!) { getTests(input: $input) { list { ${TEST} } ${TOTAL} } }
`;

/* Planner */
export const GET_CALENDAR: TypedDocumentNode<CalendarData, { startAt: string; endAt: string }> = gql`
	query ($startAt: DateTime!, $endAt: DateTime!) {
		getLessons(input: { page: 1, limit: 100, search: { startAt: $startAt, endAt: $endAt } }) {
			list { _id courseId lessonStatus lessonStartAt lessonEndAt lessonTopic lessonVideoId ${COURSE_SUMMARY} ${CLASSROOM} }
			${TOTAL}
		}
		getAssignments(input: { page: 1, limit: 100, startAt: $startAt, endAt: $endAt }) {
			list { _id courseId assignmentTitle assignmentDeadlineAt createdAt ${COURSE_SUMMARY} }
			${TOTAL}
		}
		getTests(input: { page: 1, limit: 100, startAt: $startAt, endAt: $endAt }) {
			list { _id courseId testTitle testStartAt ${COURSE_SUMMARY} }
			${TOTAL}
		}
	}
`;
/** Home of a student: lessons around today and the nearest deadlines. */
export const GET_MY_DAYS: TypedDocumentNode<
	MyDaysData,
	{ lessonsFrom: string; lessonsTo: string; deadlinesFrom: string; deadlinesTo: string }
> = gql`
	query ($lessonsFrom: DateTime!, $lessonsTo: DateTime!, $deadlinesFrom: DateTime!, $deadlinesTo: DateTime!) {
		getLessons(input: { page: 1, limit: 100, search: { startAt: $lessonsFrom, endAt: $lessonsTo } }) {
			list {
				_id courseId lessonStatus lessonStartAt lessonEndAt lessonTopic lessonFinalizedAt lessonVideoId lessonWatchedPercent lessonWaiting ${COURSE_SUMMARY} ${CLASSROOM}
			}
			${TOTAL}
		}
		getAssignments(input: { page: 1, limit: 100, startAt: $deadlinesFrom, endAt: $deadlinesTo }) {
			list { _id courseId assignmentTitle assignmentDeadlineAt mySubmissionStatus ${COURSE_SUMMARY} }
			${TOTAL}
		}
	}
`;
export const GET_MY_TODOS: ListDoc<'getMyTodos', Todo> = gql`
	query ($input: TodosInquiry!) { getMyTodos(input: $input) { list { _id todoStatus todoTitle } ${TOTAL} } }
`;
export const GET_TEST_DETAIL: Doc<'getTestDetail', TestDetail, { id: string }> = gql`
	query ($id: String!) { getTestDetail(testId: $id) {
		${TEST}
		testQuestions {
			_id questionType questionText questionOptions questionCorrect questionAnswers questionScore
		}
	} }
`;
export const GET_MY_TEST_ATTEMPT: Doc<'getMyTestAttempt', Omit<TestAttempt, 'memberData'>, { id: string }> = gql`
	query ($id: String!) {
		getMyTestAttempt(testId: $id) {
			_id
			testId
			attemptStatus
			attemptScore
			attemptFeedback
			attemptPassed
			submittedAt
			remainingSeconds
			attemptAnswers {
				questionId
				answerOptions
				answerText
				answerScore
				answerCorrect
			}
			attemptQuestions {
				_id
				questionType
				questionText
				questionOptions
				questionScore
			}
		}
	}
`;
export const GET_TEST_ATTEMPTS: ListDoc<
	'getTestAttempts',
	Omit<TestAttempt, 'attemptQuestions' | 'remainingSeconds'>,
	{ search: { testId: string; attemptStatus?: AttemptStatus } }
> = gql`
	query ($input: TestAttemptsInquiry!) { getTestAttempts(input: $input) {
		list {
			_id testId attemptStatus attemptScore attemptFeedback attemptPassed submittedAt
			attemptAnswers { questionId answerOptions answerText answerScore answerCorrect } ${MEMBER_SUMMARY}
		}
		${TOTAL}
	} }
`;

/* Messages */
export const GET_CONVERSATIONS: ListDoc<'getConversations', Conversation> = gql`
	query ($input: ConversationsInquiry!) { getConversations(input: $input) {
		list {
			memberData { _id memberFullName memberImage }
			lastMessage { _id senderId messageText createdAt }
			unreadCount
		}
		${TOTAL}
	} }
`;
export const GET_MESSAGES: ListDoc<'getMessages', Message, { memberId: string; courseId?: string }> = gql`
	query ($input: MessagesInquiry!) { getMessages(input: $input) {
		list { _id senderId messageText messageFiles { ${FILE} } createdAt readAt ${COURSE_SUMMARY} } ${TOTAL}
	} }
`;
export const GET_UNREAD_MESSAGES: Doc<'getUnreadMessageCount', number> = gql`
	query UnreadMessages {
		getUnreadMessageCount
	}
`;

/* Teaching */
export const GET_LESSON_ATTENDANCE: Doc<'getLessonAttendance', LessonAttendance, { lessonId: string }> = gql`
	query ($lessonId: String!) {
		getLessonAttendance(lessonId: $lessonId) {
			lesson {
				_id
				courseId
				lessonStatus
				lessonStartAt
				lessonEndAt
				lessonTopic
				lessonFinalizedAt
				lessonVideoId
			}
			isOpen
			total
			checkedIn
			students {
				memberId
				memberNo
				memberFullName
				memberImage
				attendanceStatus
				attendanceMethod
				attendanceReason
				checkedInAt
				watchedPercent
			}
		}
	}
`;
export const GET_COURSE_ATTENDANCE: Doc<'getCourseAttendanceStatistics', StudentStatistics[], { courseId: string }> =
	gql`
	query ($courseId: String!) { getCourseAttendanceStatistics(courseId: $courseId) {
		${MEMBER_SUMMARY} present late absent excused percent
	} }
`;
export const GET_COURSE_GRADES: Doc<'getCourseGrades', StudentGrade[], { courseId: string }> = gql`
	query ($courseId: String!) { getCourseGrades(courseId: $courseId) {
		courseId memberId gradeStatus assignmentScore testScore attendanceScore examScore totalScore gradeLetter
		gradePassed publishedAt ${MEMBER_SUMMARY}
	} }
`;
const AUDIT = `_id auditAction auditGroup auditBefore auditAfter auditIp createdAt
	actorData { _id memberFullName memberNo }`;
export const GET_COURSE_HISTORY: ListDoc<'getCourseHistory', AuditLog, { courseId: string }> = gql`
	query ($input: CourseHistoryInquiry!) { getCourseHistory(input: $input) { list { ${AUDIT} } ${TOTAL} } }
`;

/* Administration of a university */
interface TextSearch {
	search: { text?: string };
}
const UNIVERSITY = `_id universityName universityCode universityStatus universityStudents universityAddress
	universityEmail universityPhone universityTimezone universitySubjectColors
	universityPolicy {
		minCredits maxCredits allowRetake showStudentNo readOnDownload lateAfterMinutes passingScore
	}
	universityContract { startedAt endedAt maxStudents }`;
export const GET_MY_UNIVERSITY: Doc<'getMyUniversity', University> = gql`
	query { getMyUniversity { ${UNIVERSITY} } }
`;
export const GET_FACULTIES: ListDoc<'getFaculties', Faculty, TextSearch> = gql`
	query ($input: FacultiesInquiry!) { getFaculties(input: $input) {
		list { _id facultyName facultyCode facultyDesc facultyDepartments } ${TOTAL}
	} }
`;
export const GET_PROGRAMS: ListDoc<'getPrograms', Program, { search: { departmentId?: string; text?: string } }> = gql`
	query ($input: ProgramsInquiry!) { getPrograms(input: $input) {
		list {
			_id departmentId programName programCode programDesc programDegree programCredits
			departmentData { _id departmentName }
		}
		${TOTAL}
	} }
`;
export const GET_SUBJECTS: ListDoc<'getSubjects', Subject, { search: { departmentId?: string; text?: string } }> = gql`
	query ($input: SubjectsInquiry!) { getSubjects(input: $input) {
		list {
			_id departmentId subjectCode subjectName subjectDesc subjectCredits subjectCourses
			departmentData { _id departmentName } prerequisiteData { _id subjectCode subjectName }
		}
		${TOTAL}
	} }
`;
export const GET_CLASSROOMS: ListDoc<
	'getClassrooms',
	ClassroomDetail,
	{ search: { semesterId?: string; text?: string } }
> = gql`
	query ($input: ClassroomsInquiry!) { getClassrooms(input: $input) {
		list { _id classroomName classroomBuilding classroomCapacity classroomDevices } ${TOTAL}
	} }
`;
export const GET_DEVICES: ListDoc<'getDevicesByAdmin', Device, TextSearch> = gql`
	query ($input: DevicesInquiry!) { getDevicesByAdmin(input: $input) {
		list { _id classroomId deviceStatus deviceName deviceSerial lastSeenAt ${CLASSROOM} } ${TOTAL}
	} }
`;
const MEMBER_ROW = `_id memberType memberStatus memberNo memberFullName memberImage memberEmail memberPhone
	memberBirthDate memberCodeExpired memberPermissions departmentId programId lastLoginAt`;
export const GET_MEMBERS: ListDoc<
	'getMembersByAdmin',
	MemberRow,
	{ search: { memberType?: MemberType; memberStatus?: MemberStatus; departmentId?: string; text?: string } }
> = gql`
	query ($input: MembersInquiry!) { getMembersByAdmin(input: $input) { list { ${MEMBER_ROW} } ${TOTAL} } }
`;
export const GET_MEMBER_RECORD: Doc<'getAcademicRecordByAdmin', AcademicRecord, { memberId: string }> = gql`
	query ($memberId: String!) { getAcademicRecordByAdmin(memberId: $memberId) {
		records { ${ENROLLMENT} } completedCredits averageScore
	} }
`;
export const GET_COURSE_ENROLLMENTS: ListDoc<
	'getEnrollmentsByAdmin',
	MemberEnrollment,
	{ search: { courseId?: string; enrollmentStatus?: EnrollmentStatus } }
> = gql`
	query ($input: EnrollmentsInquiry!) { getEnrollmentsByAdmin(input: $input) {
		list { memberId ${ENROLLMENT} ${MEMBER_SUMMARY} } ${TOTAL}
	} }
`;
export const GET_COURSE_SCHEDULES: Doc<'getCourseSchedules', Schedule[], { courseId: string }> = gql`
	query ($courseId: String!) { getCourseSchedules(courseId: $courseId) {
		_id courseId scheduleDay scheduleStart scheduleEnd ${COURSE_SUMMARY} ${CLASSROOM}
	} }
`;
export const GET_AUDIT_LOGS: ListDoc<'getAuditLogsByAdmin', AuditLog, { search: { auditAction?: string } }> = gql`
	query ($input: AuditLogsInquiry!) { getAuditLogsByAdmin(input: $input) { list { ${AUDIT} } ${TOTAL} } }
`;
export const GET_UNIVERSITY_REPORT: Doc<'getUniversityReportByAdmin', UniversityReport, { semesterId?: string }> = gql`
	query ($semesterId: String) {
		getUniversityReportByAdmin(semesterId: $semesterId) {
			semesterData {
				_id
				semesterName
			}
			students
			teachers
			courses
			departments {
				departmentName
				students
				teachers
				courses
			}
		}
	}
`;

/* Administration of the platform */
export const GET_PLATFORM_REPORT: Doc<'getPlatformReportByAdmin', PlatformReport> = gql`
	query {
		getPlatformReportByAdmin {
			activeUniversities
			suspendedUniversities
			expiringContracts
			students
			teachers
			administrators
		}
	}
`;
export const GET_UNIVERSITIES: ListDoc<'getAllUniversitiesByAdmin', University, TextSearch> = gql`
	query ($input: UniversitiesInquiry!) { getAllUniversitiesByAdmin(input: $input) { list { ${UNIVERSITY} } ${TOTAL} } }
`;
export const GET_UNIVERSITY: Doc<'getUniversityByAdmin', University, { id: string }> = gql`
	query ($id: String!) { getUniversityByAdmin(universityId: $id) { ${UNIVERSITY} } }
`;
export const GET_UNIVERSITY_ADMINS: ListDoc<
	'getUniversityAdminsByAdmin',
	MemberRow,
	{ search: { universityId: string; text?: string } }
> = gql`
	query ($input: UniversityAdminsInquiry!) { getUniversityAdminsByAdmin(input: $input) {
		list { ${MEMBER_ROW} } ${TOTAL}
	} }
`;
