'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { useToken } from '@/libs/auth';
import { useTheme } from '@/libs/theme';
import { RoleGuide, rolesGuide } from '../common/RoleGuide';
import { Logo } from '../common/ui';
import { ThemeSwitch } from '../layout/ThemeSwitch';
import { ContactForm } from './ContactForm';

const features = [
	{
		title: 'Attendance without a paper list',
		text: 'Students show a code on the phone or touch a card to the scanner in the classroom.',
	},
	{
		title: 'Registration that checks itself',
		text: 'Credit limits, free places, required subjects and timetable clashes are checked before a student is registered.',
	},
	{
		title: 'Lessons that go on at home',
		text: 'A teacher can hold a lesson by video, and watching it counts as attendance.',
	},
	{
		title: 'Work and grades together',
		text: 'Materials, assignments, tests, messages and grades of a subject are on its own page.',
	},
];
/** The platform owner is the one who reads this form, so a visitor sees only the people of a university. */
const universityRoles = rolesGuide.slice(1);

const onScroll = (onChange: () => void) => {
	window.addEventListener('scroll', onChange, { passive: true });
	return () => window.removeEventListener('scroll', onChange);
};
/** What lies under the menu decides its colours. */
const getPlace = () => {
	const photo = document.querySelector('.hall')?.getBoundingClientRect();
	if (!photo || photo.top > -8) return 'top';
	return photo.bottom > 60 ? 'photo' : 'page';
};

/** The open website, also for people who are signed in: what Nexora is, how a university works on it, and a way to ask for it. */
export function Welcome() {
	useTheme(true);
	const place = useSyncExternalStore(onScroll, getPlace, () => 'top');
	const enter = useToken() ? { href: '/', label: 'My page' } : { href: '/login', label: 'Sign in' };
	return (
		<>
			<a className="skip-link" href="#main">
				Skip to content
			</a>
			<header className={`sitebar sitebar--open sitebar--${place}`}>
				<div className="sitebar__row">
					<Link className="sitebar__logo" href="/welcome">
						<Logo height={40} />
					</Link>
					<nav aria-label="Main">
						<a href="#features">What it does</a>
						<a href="#how">How it works</a>
						<a href="#contact">Contact</a>
					</nav>
					<ThemeSwitch />
					<Link className="sitebar__enter" href={enter.href}>
						{enter.label}
					</Link>
				</div>
			</header>
			<main id="main" className="welcome">
				<div className="hall">
					<Image src="/hall.webp" alt="" fill preload sizes="100vw" />
					<h1>The whole university in one place</h1>
					<a href="#contact">Bring Nexora to your university</a>
				</div>
				<section id="features" className="welcome__features">
					<div className="welcome__photo">
						<Image src="/students.webp" alt="" fill sizes="(max-width: 900px) 100vw, 600px" />
					</div>
					<div>
						<h2>Less paperwork around every lesson</h2>
						<dl>
							{features.map(({ title, text }) => (
								<div key={title}>
									<dt>{title}</dt>
									<dd>{text}</dd>
								</div>
							))}
						</dl>
					</div>
				</section>
				<section id="how">
					<h2>See how each person works</h2>
					<RoleGuide parts={universityRoles} />
				</section>
				<section id="contact" className="welcome__contact">
					<div>
						<h2>Bring Nexora to your university</h2>
						<p>Tell us about your university. We read every request and answer by email.</p>
					</div>
					<ContactForm />
				</section>
			</main>
			<footer className="welcome__foot">
				<Logo height={32} />
				<Link href={enter.href}>{enter.label}</Link>
			</footer>
		</>
	);
}
