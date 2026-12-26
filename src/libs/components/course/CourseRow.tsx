import Link from 'next/link';
import { colorStyle, languageNames, periodText, plural } from '@/libs/config';
import type { Course, CourseSummary } from '@/libs/types';

/** One subject in any list of subjects: code, name, teacher, language, credits, and day with periods. */
export function CourseRow({
	course,
	notes = [],
	children,
	action,
}: {
	/** An enrollment knows only the summary until the whole subject is loaded. */
	course: CourseSummary & Partial<Course>;
	/** Short facts after the credits, for example the free seats. */
	notes?: (string | false | null | undefined)[];
	children?: React.ReactNode;
	action?: React.ReactNode;
}) {
	const facts = [
		course.teacherData?.memberFullName,
		course.courseLanguage && languageNames[course.courseLanguage],
		course.courseCredits !== undefined && plural(course.courseCredits, 'credit'),
		...notes,
	];
	return (
		<li>
			<div>
				<h3>
					<span className="courses__code" style={colorStyle(course.courseColor)}>
						{course.courseCode}
					</span>
					<Link href={`/courses/${course._id}`}>{course.courseTitle}</Link>
				</h3>
				<p className="courses__facts">
					<span>{facts.filter(Boolean).join(', ')}</span>
					{course.scheduleList !== undefined && (
						<b>{course.scheduleList?.map(periodText).join('; ') || 'No timetable yet'}</b>
					)}
				</p>
				{children}
			</div>
			{action}
		</li>
	);
}
