'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

interface Step {
	title: string;
	text: string;
	/** What to press, in order, with the words that are on the screen. */
	press: string[];
	/** The page where this is done. It is a link only for people who may open it. */
	href?: string;
}
interface Part {
	role: string;
	photo: string;
	/** Which piece of the photo stays in view when it is cut. */
	focus?: string;
	lead: string;
	steps: Step[];
}

export const rolesGuide: Part[] = [
	{
		role: 'Platform owner',
		photo: 'hall',
		lead: 'Opens the door for a new university.',
		steps: [
			{
				title: 'Add the university',
				text: 'Give its name, short code, time zone, contract dates and the most students it may have.',
				press: ['Home', 'Add university'],
				href: '/',
			},
			{
				title: 'Give it an administrator',
				text: 'Open the university from the list. Choose what the administrator may manage, then pass on the temporary password that appears.',
				press: ['Home', 'Name of the university', 'Add administrator'],
				href: '/',
			},
		],
	},
	{
		role: 'Administrator',
		photo: 'campus',
		focus: '50% 40%',
		lead: 'Prepares the university, from faculties to the weekly timetable.',
		steps: [
			{
				title: 'Build the structure',
				text: 'Add faculties first, then their departments, then the programs students study in.',
				press: ['Structure', 'Add faculty', 'Add department', 'Add program'],
				href: '/manage/structure',
			},
			{
				title: 'Add the teachers',
				text: 'Every teacher belongs to a department. The date of birth makes the code for the first sign-in.',
				press: ['People', 'Teachers', 'Add teacher'],
				href: '/manage/people',
			},
			{
				title: 'Add the students',
				text: 'Every student belongs to a program and gets a sign-in code in the same way.',
				press: ['People', 'Students', 'Add student'],
				href: '/manage/people',
			},
			{
				title: 'Open the semester',
				text: 'Set its first and last day and when registration opens. Add the subjects and classrooms on the same page.',
				press: ['Semesters', 'Add semester', 'Add subject', 'Add classroom'],
				href: '/manage/academics',
			},
			{
				title: 'Put a teacher on a subject',
				text: 'A section is one subject in one semester with one teacher. Open it afterwards to set its days, hours and classroom.',
				press: ['Subjects', 'Add section', 'Add weekly lesson'],
				href: '/manage/courses',
			},
		],
	},
	{
		role: 'Teacher',
		photo: 'students',
		lead: 'Runs the lessons and gives the grades.',
		steps: [
			{
				title: 'Share the material',
				text: 'Upload files for the subject, or a video lesson when there is no class that day.',
				press: ['Subjects', 'Materials', 'Add material'],
			},
			{
				title: 'Take attendance',
				text: 'Open attendance when the lesson starts and close it at the end. Students see the result only after it is closed.',
				press: ['Home', 'Open attendance', 'Close attendance'],
			},
			{
				title: 'Give work and grade it',
				text: 'New answers wait under Submitted until they are graded.',
				press: ['Assign', 'Submitted'],
			},
		],
	},
	{
		role: 'Student',
		photo: 'friends',
		focus: '50% 62%',
		lead: 'Chooses subjects and studies, on a phone or a computer.',
		steps: [
			{
				title: 'Register for subjects',
				text: 'Choose from the open subjects while registration is on.',
				press: ['Registration'],
			},
			{
				title: 'Check in to the lesson',
				text: 'Show the code on the phone to the scanner in the classroom.',
				press: ['Home', 'Show attendance code'],
			},
			{
				title: 'Hand in work on time',
				text: 'To-do collects everything that is due, the nearest first.',
				press: ['To-do'],
			},
		],
	},
];

/** Photos to choose a person from, and the steps of the chosen one. */
export function RoleGuide({
	parts,
	start = 0,
	canOpen,
}: {
	parts: Part[];
	start?: number;
	/** Without it no step has a link. */
	canOpen?: (href: string) => boolean;
}) {
	const [chosen, setChosen] = useState(start);
	const part = parts[chosen];
	return (
		<>
			<div className="guide__people" role="group" aria-label="Whose work to show">
				{parts.map(({ role, photo, focus }, index) => (
					<button key={role} aria-pressed={index === chosen} onClick={() => setChosen(index)}>
						<Image
							src={`/${photo}.webp`}
							alt=""
							fill
							loading="eager"
							sizes="(max-width: 640px) 100vw, 700px"
							style={{ objectPosition: focus }}
						/>
						<span>{role}</span>
					</button>
				))}
			</div>
			<section className="guide__part" aria-live="polite">
				<h3>{part.role}</h3>
				<p>{part.lead}</p>
				<ol key={part.role}>
					{part.steps.map(({ title, text, press, href }) => (
						<li key={title}>
							<div>
								<h4>{title}</h4>
								<p>{text}</p>
							</div>
							<div className="guide__press">
								<ul aria-label="What to press">
									{press.map((word) => (
										<li key={word}>{word}</li>
									))}
								</ul>
								{href && canOpen?.(href) && (
									<Link href={href} aria-label={`Open the page: ${title}`}>
										Open the page
									</Link>
								)}
							</div>
						</li>
					))}
				</ol>
			</section>
		</>
	);
}
