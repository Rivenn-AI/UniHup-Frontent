import { gql, type TypedDocumentNode } from '@apollo/client';
import type {
	Contact,
	ContactStatus,
	Course,
	CourseGrading,
	CourseLanguage,
	CourseSyllabus,
	DeviceActivation,
	Enrollment,
	FileGroup,
	MaterialWatch,
	Member,
	MemberType,
	Notification,
	Submission,
	TemporaryPassword,
	TestAttempt,
	Todo,
} from '@/libs/types';

type Doc<Name extends string, Result, Vars extends Record<string, unknown> = Record<string, never>> = TypedDocumentNode<
	Record<Name, Result>,
	Vars
>;
type Signed = Pick<Member, '_id' | 'memberPasswordTemp'> & { accessToken: string | null };

/* Member */
export const LOGIN: Doc<
	'login',
	Signed,
	{ input: { universityCode?: string; memberType?: MemberType; memberNo: string; memberPassword: string } }
> = gql`
	mutation ($input: LoginInput!) {
		login(input: $input) {
			_id
			memberPasswordTemp
			accessToken
		}
	}
`;
export const CHANGE_PASSWORD: Doc<
	'changePassword',
	Signed,
	{ input: { currentPassword: string; newPassword: string } }
> = gql`
	mutation ($input: PasswordUpdate!) {
		changePassword(input: $input) {
			_id
			memberPasswordTemp
			accessToken
		}
	}
`;
export const UPDATE_PROFILE: Doc<
	'updateMyProfile',
	Pick<Member, '_id' | 'memberImage' | 'memberEmail' | 'memberPhone' | 'memberPrivacy'>,
	{
		input: {
			memberEmail?: string;
			memberPhone?: string;
			imageFileId?: string;
			memberPrivacy?: { showImage: boolean; showProgram: boolean };
		};
	}
> = gql`
	mutation ($input: ProfileUpdate!) {
		updateMyProfile(input: $input) {
			_id
			memberImage
			memberEmail
			memberPhone
			memberPrivacy {
				showImage
				showProgram
			}
		}
	}
`;
export const LOGOUT_ALL: Doc<'logoutAllDevices', boolean> = gql`
	mutation {
		logoutAllDevices
	}
`;

/* Registration */
export const CREATE_ENROLLMENTS: Doc<
	'createEnrollments',
	Pick<Enrollment, '_id'>[],
	{ input: { courseIds: string[] } }
> = gql`
	mutation ($input: EnrollmentsInput!) {
		createEnrollments(input: $input) {
			_id
			enrollmentStatus
		}
	}
`;
export const DROP_ENROLLMENT: Doc<'dropEnrollment', Pick<Enrollment, '_id'>, { courseId: string }> = gql`
	mutation ($courseId: String!) {
		dropEnrollment(courseId: $courseId) {
			_id
			enrollmentStatus
		}
	}
`;

/* Notifications */
export const READ_NOTIFICATION: Doc<
	'readNotification',
	Pick<Notification, '_id' | 'notificationStatus'>,
	{ id: string }
> = gql`
	mutation ($id: String!) {
		readNotification(notificationId: $id) {
			_id
			notificationStatus
		}
	}
`;
export const READ_ALL_NOTIFICATIONS: Doc<'readAllNotifications', boolean> = gql`
	mutation {
		readAllNotifications
	}
`;

/** Forms build these inputs from their own fields, and the API validates every one of them. */
type Saved = { _id: string };
type FormInput = { input: Record<string, unknown> };

/* Files */
export const CREATE_FILE_UPLOAD: Doc<
	'createFileUpload',
	{ fileId: string; uploadUrl: string; uploadHeaders: { name: string; value: string }[] },
	{ input: { fileGroup: FileGroup; fileName: string; fileSize: number } }
> = gql`
	mutation ($input: FileInput!) {
		createFileUpload(input: $input) {
			fileId
			uploadUrl
			uploadHeaders {
				name
				value
			}
		}
	}
`;
export const COMPLETE_FILE_UPLOAD: Doc<
	'completeFileUpload',
	{ _id: string; fileName: string; fileType: string; fileSize: number },
	{ id: string }
> = gql`
	mutation ($id: String!) {
		completeFileUpload(fileId: $id) {
			_id
			fileName
			fileType
			fileSize
		}
	}
`;

/* Learning */
export const SAVE_SUBMISSION: Doc<
	'saveSubmission',
	Pick<Submission, '_id' | 'submissionStatus'>,
	{
		input: {
			assignmentId: string;
			submissionText?: string;
			submissionLinks: string[];
			fileIds: string[];
			isSubmit: boolean;
		};
	}
> = gql`
	mutation ($input: SubmissionInput!) {
		saveSubmission(input: $input) {
			_id
			submissionStatus
		}
	}
`;
interface AnswersInput extends Record<string, unknown> {
	input: { attemptId: string; answers: { questionId: string; answerOptions?: number[]; answerText?: string }[] };
}
type AttemptState = Pick<TestAttempt, '_id' | 'attemptStatus'>;
export const START_TEST: Doc<'startTestAttempt', AttemptState, { id: string }> = gql`
	mutation ($id: String!) {
		startTestAttempt(testId: $id) {
			_id
			attemptStatus
		}
	}
`;
export const SAVE_ANSWERS: Doc<'saveTestAnswers', Pick<TestAttempt, 'remainingSeconds'>, AnswersInput> = gql`
	mutation ($input: TestAnswersInput!) {
		saveTestAnswers(input: $input) {
			remainingSeconds
		}
	}
`;
export const SUBMIT_TEST: Doc<'submitTestAttempt', AttemptState, AnswersInput> = gql`
	mutation ($input: TestAnswersInput!) {
		submitTestAttempt(input: $input) {
			_id
			attemptStatus
		}
	}
`;

/* Messages */
export const CREATE_MESSAGE: Doc<
	'createMessage',
	Saved,
	{ input: { recipientId: string; courseId?: string; messageText?: string; fileIds: string[] } }
> = gql`
	mutation ($input: MessageInput!) {
		createMessage(input: $input) {
			_id
		}
	}
`;
export const CREATE_COURSE_MESSAGE: Doc<
	'createCourseMessage',
	number,
	{ input: { courseId: string; messageText: string } }
> = gql`
	mutation ($input: CourseMessageInput!) {
		createCourseMessage(input: $input)
	}
`;
export const READ_MESSAGES: Doc<'readMessages', number, { memberId: string }> = gql`
	mutation ($memberId: String!) {
		readMessages(memberId: $memberId)
	}
`;

/* Teaching */
export const UPDATE_COURSE: Doc<
	'updateCourse',
	Saved,
	{
		input: {
			_id: string;
			courseTitle?: string;
			courseDesc?: string;
			courseLanguage?: CourseLanguage;
			courseSyllabus?: Partial<{ [Key in keyof CourseSyllabus]: NonNullable<CourseSyllabus[Key]> }>;
			courseGrading?: CourseGrading;
		};
	}
> = gql`
	mutation ($input: CourseUpdate!) {
		updateCourse(input: $input) {
			_id
		}
	}
`;
export const CREATE_MATERIAL: Doc<'createMaterial', Saved, FormInput> = gql`
	mutation ($input: MaterialInput!) {
		createMaterial(input: $input) {
			_id
		}
	}
`;
export const WATCH_MATERIAL: Doc<
	'watchMaterial',
	MaterialWatch,
	{ input: { materialId: string; from: number; to: number } }
> = gql`
	mutation ($input: MaterialWatchInput!) {
		watchMaterial(input: $input) {
			watchedPercent
			watchedParts {
				from
				to
			}
			isComplete
		}
	}
`;
export const UPDATE_MATERIAL: Doc<'updateMaterial', Saved, FormInput> = gql`
	mutation ($input: MaterialUpdate!) {
		updateMaterial(input: $input) {
			_id
		}
	}
`;
export const REMOVE_MATERIAL: Doc<'removeMaterial', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeMaterial(materialId: $id) {
			_id
		}
	}
`;
export const CREATE_ASSIGNMENT: Doc<'createAssignment', Saved, FormInput> = gql`
	mutation ($input: AssignmentInput!) {
		createAssignment(input: $input) {
			_id
		}
	}
`;
export const UPDATE_ASSIGNMENT: Doc<'updateAssignment', Saved, FormInput> = gql`
	mutation ($input: AssignmentUpdate!) {
		updateAssignment(input: $input) {
			_id
		}
	}
`;
export const REMOVE_ASSIGNMENT: Doc<'removeAssignment', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeAssignment(assignmentId: $id) {
			_id
		}
	}
`;
export const GRADE_SUBMISSION: Doc<
	'gradeSubmission',
	Saved,
	{ input: { _id: string; submissionScore?: number; submissionFeedback?: string } }
> = gql`
	mutation ($input: SubmissionGradeUpdate!) {
		gradeSubmission(input: $input) {
			_id
			submissionStatus
			submissionScore
			submissionFeedback
		}
	}
`;
export const CREATE_TEST: Doc<'createTest', Saved, FormInput> = gql`
	mutation ($input: TestInput!) {
		createTest(input: $input) {
			_id
		}
	}
`;
export const UPDATE_TEST: Doc<'updateTest', Saved, FormInput> = gql`
	mutation ($input: TestUpdate!) {
		updateTest(input: $input) {
			_id
		}
	}
`;
export const PUBLISH_TEST: Doc<'publishTest', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		publishTest(testId: $id) {
			_id
			testStatus
		}
	}
`;
export const PUBLISH_TEST_RESULTS: Doc<'publishTestResults', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		publishTestResults(testId: $id) {
			_id
			testResultsPublished
		}
	}
`;
export const REMOVE_TEST: Doc<'removeTest', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeTest(testId: $id) {
			_id
		}
	}
`;
export const GRADE_ATTEMPT: Doc<
	'gradeTestAttempt',
	Saved,
	{ input: { _id: string; scores: { questionId: string; answerScore: number }[]; attemptFeedback?: string } }
> = gql`
	mutation ($input: TestAttemptGradeUpdate!) {
		gradeTestAttempt(input: $input) {
			_id
		}
	}
`;
export const UPDATE_ATTENDANCE: Doc<
	'updateAttendance',
	Saved,
	{ input: { lessonId: string; memberId: string; attendanceStatus: string; attendanceReason?: string } }
> = gql`
	mutation ($input: AttendanceUpdate!) {
		updateAttendance(input: $input) {
			_id
		}
	}
`;
export const FINALIZE_ATTENDANCE: Doc<'finalizeAttendance', { total: number }, { lessonId: string }> = gql`
	mutation ($lessonId: String!) {
		finalizeAttendance(lessonId: $lessonId) {
			total
		}
	}
`;
export const UPDATE_LESSON: Doc<'updateLesson', Saved, { input: { _id: string; lessonTopic: string } }> = gql`
	mutation ($input: LessonUpdate!) {
		updateLesson(input: $input) {
			_id
			lessonTopic
		}
	}
`;
export const UPDATE_EXAM_SCORE: Doc<
	'updateExamScore',
	{ memberId: string },
	{ input: { courseId: string; memberId: string; examScore: number } }
> = gql`
	mutation ($input: ExamScoreUpdate!) {
		updateExamScore(input: $input) {
			memberId
		}
	}
`;
export const PUBLISH_GRADES: Doc<'publishGrades', { memberId: string }[], { courseId: string }> = gql`
	mutation ($courseId: String!) {
		publishGrades(courseId: $courseId) {
			memberId
		}
	}
`;

/* Administration of a university */
export const UPDATE_SETTINGS: Doc<'updateUniversitySettings', Saved, FormInput> = gql`
	mutation ($input: UniversitySettingsUpdate!) {
		updateUniversitySettings(input: $input) {
			_id
		}
	}
`;
export const CREATE_FACULTY: Doc<'createFacultyByAdmin', Saved, FormInput> = gql`
	mutation ($input: FacultyInput!) {
		createFacultyByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_FACULTY: Doc<'updateFacultyByAdmin', Saved, FormInput> = gql`
	mutation ($input: FacultyUpdate!) {
		updateFacultyByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_FACULTY: Doc<'removeFacultyByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeFacultyByAdmin(facultyId: $id) {
			_id
		}
	}
`;
export const CREATE_DEPARTMENT: Doc<'createDepartmentByAdmin', Saved, FormInput> = gql`
	mutation ($input: DepartmentInput!) {
		createDepartmentByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_DEPARTMENT: Doc<'updateDepartmentByAdmin', Saved, FormInput> = gql`
	mutation ($input: DepartmentUpdate!) {
		updateDepartmentByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_DEPARTMENT: Doc<'removeDepartmentByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeDepartmentByAdmin(departmentId: $id) {
			_id
		}
	}
`;
export const CREATE_PROGRAM: Doc<'createProgramByAdmin', Saved, FormInput> = gql`
	mutation ($input: ProgramInput!) {
		createProgramByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_PROGRAM: Doc<'updateProgramByAdmin', Saved, FormInput> = gql`
	mutation ($input: ProgramUpdate!) {
		updateProgramByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_PROGRAM: Doc<'removeProgramByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeProgramByAdmin(programId: $id) {
			_id
		}
	}
`;
export const CREATE_SEMESTER: Doc<'createSemesterByAdmin', Saved, FormInput> = gql`
	mutation ($input: SemesterInput!) {
		createSemesterByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_SEMESTER: Doc<'updateSemesterByAdmin', Saved, FormInput> = gql`
	mutation ($input: SemesterUpdate!) {
		updateSemesterByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_SEMESTER: Doc<'removeSemesterByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeSemesterByAdmin(semesterId: $id) {
			_id
		}
	}
`;
export const CREATE_SUBJECT: Doc<'createSubjectByAdmin', Saved, FormInput> = gql`
	mutation ($input: SubjectInput!) {
		createSubjectByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_SUBJECT: Doc<'updateSubjectByAdmin', Saved, FormInput> = gql`
	mutation ($input: SubjectUpdate!) {
		updateSubjectByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_SUBJECT: Doc<'removeSubjectByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeSubjectByAdmin(subjectId: $id) {
			_id
		}
	}
`;
export const CREATE_CLASSROOM: Doc<'createClassroomByAdmin', Saved, FormInput> = gql`
	mutation ($input: ClassroomInput!) {
		createClassroomByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_CLASSROOM: Doc<'updateClassroomByAdmin', Saved, FormInput> = gql`
	mutation ($input: ClassroomUpdate!) {
		updateClassroomByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_CLASSROOM: Doc<'removeClassroomByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeClassroomByAdmin(classroomId: $id) {
			_id
		}
	}
`;
export const CREATE_COURSE: Doc<'createCourseByAdmin', Saved, FormInput> = gql`
	mutation ($input: CourseInput!) {
		createCourseByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_COURSE_BY_ADMIN: Doc<
	'updateCourseByAdmin',
	Pick<Course, '_id' | 'courseSection' | 'courseLanguage' | 'courseCapacity'>,
	FormInput
> = gql`
	mutation ($input: CourseAdminUpdate!) {
		updateCourseByAdmin(input: $input) {
			_id
			courseSection
			courseLanguage
			courseCapacity
		}
	}
`;
export const REMOVE_COURSE: Doc<'removeCourseByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeCourseByAdmin(courseId: $id) {
			_id
		}
	}
`;
export const UPDATE_COURSE_TEACHER: Doc<'updateCourseTeacherByAdmin', Saved, FormInput> = gql`
	mutation ($input: CourseTeacherUpdate!) {
		updateCourseTeacherByAdmin(input: $input) {
			_id
		}
	}
`;
export const CREATE_SCHEDULE: Doc<'createScheduleByAdmin', Saved, FormInput> = gql`
	mutation ($input: ScheduleInput!) {
		createScheduleByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_SCHEDULE: Doc<'updateScheduleByAdmin', Saved, FormInput> = gql`
	mutation ($input: ScheduleUpdate!) {
		updateScheduleByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_SCHEDULE: Doc<'removeScheduleByAdmin', Saved, { id: string }> = gql`
	mutation ($id: String!) {
		removeScheduleByAdmin(scheduleId: $id) {
			_id
		}
	}
`;
export const UPDATE_LESSON_BY_ADMIN: Doc<'updateLessonByAdmin', Saved, FormInput> = gql`
	mutation ($input: LessonAdminUpdate!) {
		updateLessonByAdmin(input: $input) {
			_id
		}
	}
`;
type Place = { input: { memberId: string; courseId: string } };
export const CREATE_ENROLLMENT_BY_ADMIN: Doc<'createEnrollmentByAdmin', Saved, Place> = gql`
	mutation ($input: EnrollmentAdminInput!) {
		createEnrollmentByAdmin(input: $input) {
			_id
		}
	}
`;
export const REMOVE_ENROLLMENT_BY_ADMIN: Doc<'removeEnrollmentByAdmin', Saved, Place> = gql`
	mutation ($input: EnrollmentAdminInput!) {
		removeEnrollmentByAdmin(input: $input) {
			_id
		}
	}
`;
export const UPDATE_GRADE_BY_ADMIN: Doc<'updateGradeByAdmin', { memberId: string }, FormInput> = gql`
	mutation ($input: GradeAdminUpdate!) {
		updateGradeByAdmin(input: $input) {
			memberId
		}
	}
`;
const PASSWORD = `memberNo temporaryPassword expiresAt`;
export const CREATE_TEACHER: Doc<'createTeacherByAdmin', TemporaryPassword, FormInput> = gql`
	mutation ($input: TeacherInput!) { createTeacherByAdmin(input: $input) { ${PASSWORD} } }
`;
export const CREATE_STUDENT: Doc<'createStudentByAdmin', TemporaryPassword, FormInput> = gql`
	mutation ($input: StudentInput!) { createStudentByAdmin(input: $input) { ${PASSWORD} } }
`;
export const UPDATE_MEMBER: Doc<'updateMemberByAdmin', Saved, FormInput> = gql`
	mutation ($input: MemberUpdate!) {
		updateMemberByAdmin(input: $input) {
			_id
		}
	}
`;
export const RESET_PASSWORD: Doc<'resetMemberPasswordByAdmin', TemporaryPassword, { memberId: string }> = gql`
	mutation ($memberId: String!) { resetMemberPasswordByAdmin(memberId: $memberId) { ${PASSWORD} } }
`;
const ACTIVATION = `deviceId activationCode expiresAt`;
export const CREATE_DEVICE: Doc<'createDeviceByAdmin', DeviceActivation, FormInput> = gql`
	mutation ($input: DeviceInput!) { createDeviceByAdmin(input: $input) { ${ACTIVATION} } }
`;
export const RESET_DEVICE: Doc<'resetDeviceByAdmin', DeviceActivation, { deviceId: string }> = gql`
	mutation ($deviceId: String!) { resetDeviceByAdmin(deviceId: $deviceId) { ${ACTIVATION} } }
`;
export const UPDATE_DEVICE: Doc<'updateDeviceByAdmin', Saved, FormInput> = gql`
	mutation ($input: DeviceUpdate!) {
		updateDeviceByAdmin(input: $input) {
			_id
		}
	}
`;

/* Administration of the platform */
export const CREATE_UNIVERSITY: Doc<'createUniversityByAdmin', Saved, FormInput> = gql`
	mutation ($input: UniversityInput!) {
		createUniversityByAdmin(input: $input) {
			_id
		}
	}
`;
/** Open to everyone: a guest writes to the platform owner. */
export const CREATE_CONTACT: Doc<'createContact', boolean, FormInput> = gql`
	mutation ($input: ContactInput!) {
		createContact(input: $input)
	}
`;
export const UPDATE_CONTACT: Doc<
	'updateContactByAdmin',
	Pick<Contact, '_id' | 'contactStatus'>,
	{ input: { _id: string; contactStatus: ContactStatus } }
> = gql`
	mutation ($input: ContactUpdate!) {
		updateContactByAdmin(input: $input) {
			_id
			contactStatus
		}
	}
`;
export const UPDATE_UNIVERSITY: Doc<'updateUniversityByAdmin', Saved, FormInput> = gql`
	mutation ($input: UniversityUpdate!) {
		updateUniversityByAdmin(input: $input) {
			_id
		}
	}
`;
export const CREATE_UNIVERSITY_ADMIN: Doc<'createUniversityAdminByAdmin', TemporaryPassword, FormInput> = gql`
	mutation ($input: UniversityAdminInput!) { createUniversityAdminByAdmin(input: $input) { ${PASSWORD} } }
`;
export const UPDATE_UNIVERSITY_ADMIN: Doc<'updateUniversityAdminByAdmin', Saved, FormInput> = gql`
	mutation ($input: UniversityAdminUpdate!) {
		updateUniversityAdminByAdmin(input: $input) {
			_id
		}
	}
`;

/* To-do */
export const CREATE_TODO: Doc<'createTodo', Todo, { input: { todoTitle: string } }> = gql`
	mutation ($input: TodoInput!) {
		createTodo(input: $input) {
			_id
			todoStatus
			todoTitle
		}
	}
`;
export const UPDATE_TODO: Doc<'updateTodo', Todo, { input: Pick<Todo, '_id' | 'todoStatus'> }> = gql`
	mutation ($input: TodoUpdate!) {
		updateTodo(input: $input) {
			_id
			todoStatus
			todoTitle
		}
	}
`;
export const REMOVE_TODO: Doc<'removeTodo', Pick<Todo, '_id'>, { id: string }> = gql`
	mutation ($id: String!) {
		removeTodo(todoId: $id) {
			_id
		}
	}
`;
