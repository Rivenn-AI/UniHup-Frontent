'use client';

import Link from 'next/link';
import { languageNames, placeName, plural, weekdays } from '@/libs/config';
import { useCourse } from '@/libs/hooks/useCourse';
import { useMember } from '@/libs/hooks/useMember';

function Lines({ title, items }: { title: string; items?: string[] | null }) {
	if (!items?.length) return null;
	return (
		<section>
			<h2>{title}</h2>
			<ul>
				{items.map((item, index) => (
					<li key={index}>{item}</li>
				))}
			</ul>
		</section>
	);
}
function Text({ title, text }: { title: string; text?: string | null }) {
	if (!text) return null;
	return (
		<section>
			<h2>{title}</h2>
			<p className="prose">{text}</p>
		</section>
	);
}

export function CourseAbout() {
	const isStudent = useMember().memberType === 'STUDENT';
	const { course, isInside } = useCourse();
	const { courseSyllabus: syllabus, courseGrading: grading, teacherData: teacher } = course;
	const parts = [
		{ name: 'Exam', value: grading.exam },
		{ name: 'Assignments', value: grading.assignment },
		{ name: 'Tests', value: grading.test },
		{ name: 'Attendance', value: grading.attendance },
	].filter((part) => part.value > 0);

	return (
		<div className="about">
			<div>
				{!isStudent && isInside && course.courseStatus === 'ACTIVE' && (
					<Link className="btn about__edit" href={`/courses/${course._id}/edit`}>
						Edit the subject
					</Link>
				)}
				{course.courseDesc && <p className="lead">{course.courseDesc}</p>}
				<Text title="Introduction" text={syllabus?.introduction} />
				<Lines title="What you will learn" items={syllabus?.objectives} />
				{!!syllabus?.weeklyPlan?.length && (
					<section>
						<h2>Plan by week</h2>
						<ol className="plan">
							{syllabus.weeklyPlan.map((item) => (
								<li key={item.week}>
									<span>Week {item.week}</span>
									<div>
										<h3>{item.topic}</h3>
										{item.desc && <p>{item.desc}</p>}
									</div>
								</li>
							))}
						</ol>
					</section>
				)}
				<section>
					<h2>How the grade is made</h2>
					<ul className="bars">
						{parts.map((part) => (
							<li key={part.name}>
								<span>{part.name}</span>
								<i style={{ width: `${part.value}%` }} />
								<b>{part.value}%</b>
							</li>
						))}
					</ul>
				</section>
				<Text title="Assessment criteria" text={syllabus?.assessmentCriteria} />
				<Text title="Exam" text={syllabus?.examInfo} />
				<Lines title="Tools and software" items={syllabus?.tools} />
				<Lines title="Textbooks" items={syllabus?.textbooks} />
				<Text title="Rules of the subject" text={syllabus?.policies} />
			</div>
			<aside>
				<dl className="facts">
					<div>
						<dt>Teacher</dt>
						<dd>
							{teacher?.memberFullName ?? 'Not assigned'}
							{teacher?.memberEmail && <a href={`mailto:${teacher.memberEmail}`}>{teacher.memberEmail}</a>}
							{teacher?.memberPhone && <a href={`tel:${teacher.memberPhone}`}>{teacher.memberPhone}</a>}
						</dd>
					</div>
					<div>
						<dt>Classes</dt>
						<dd>
							{course.scheduleList?.length
								? course.scheduleList.map((item) => (
										<span key={item._id}>
											{weekdays[item.scheduleDay - 1]} {item.scheduleStart} to {item.scheduleEnd}
											<small>{placeName(item)}</small>
										</span>
									))
								: 'No timetable yet'}
						</dd>
					</div>
					<div>
						<dt>Credits</dt>
						<dd>{course.courseCredits}</dd>
					</div>
					<div>
						<dt>Taught in</dt>
						<dd>{languageNames[course.courseLanguage]}</dd>
					</div>
					<div>
						<dt>Department</dt>
						<dd>{course.departmentData?.departmentName}</dd>
					</div>
					<div>
						<dt>Seats</dt>
						<dd>
							{plural(course.courseEnrolled, 'student')} of {course.courseCapacity}
						</dd>
					</div>
				</dl>
				{isStudent && !isInside && course.courseAvailable && (
					<Link className="btn btn--primary btn--wide" href="/registration">
						Go to registration
					</Link>
				)}
			</aside>
		</div>
	);
}
