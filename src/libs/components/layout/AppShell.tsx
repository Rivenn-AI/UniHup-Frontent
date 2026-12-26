'use client';

import { useQuery } from '@apollo/client/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { GET_MY_PROFILE, GET_NEW_SUBMISSION_COUNT, GET_UNREAD_COUNT, GET_UNREAD_MESSAGES } from '@/apollo/queries';
import { setToken, useToken } from '@/libs/auth';
import { errorMessage } from '@/libs/errors';
import { MemberContext } from '@/libs/hooks/useMember';
import { manageLinks } from '../admin/links';
import { Icon } from '../common/Icon';
import { Failed, Loading, Logo } from '../common/ui';
import { PhoneMenu, PhoneTabs, type PhoneLink } from './PhoneNav';
import { Rail } from './Rail';

/** On a phone a student gets these behind the menu button; the everyday pages are at the bottom. */
const studentMenu: PhoneLink[] = [
	{ href: '/courses', label: 'Subjects', icon: 'subjects' },
	{ href: '/registration', label: 'Registration', icon: 'addPage' },
	{ href: '/record', label: 'Record', icon: 'record' },
	{ href: '/account', label: 'Settings', icon: 'settings' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
	const token = useToken();
	const router = useRouter();
	const pathname = usePathname();
	const isLeaving = useRef(false);
	const { data, error, refetch } = useQuery(GET_MY_PROFILE, { skip: !token });
	const member = data?.getMyProfile;
	const isTemporary =
		member?.memberPasswordTemp || (error && errorMessage(error) === 'Please change your temporary password first!');
	const hasNotifications = !!member && !isTemporary && member.memberType !== 'SUPER_ADMIN';
	const unread = useQuery(GET_UNREAD_COUNT, { skip: !hasNotifications, pollInterval: 60_000 });

	const hasMessages = hasNotifications && member.memberType !== 'UNIVERSITY_ADMIN';
	const isTeacher = hasMessages && member.memberType === 'TEACHER';
	const work = useQuery(GET_NEW_SUBMISSION_COUNT, { skip: !isTeacher, pollInterval: 60_000 });
	const messages = useQuery(GET_UNREAD_MESSAGES, { skip: !hasMessages, pollInterval: 30_000 });

	useEffect(() => {
		// After "Sign out" the next person may have another role, so only an ended session returns to the same page.
		if (token === null) {
			const isHome = pathname === '/' || isLeaving.current;
			router.replace(isHome ? '/login' : `/login?next=${encodeURIComponent(pathname)}`);
		}
		if (token && isTemporary) router.replace('/password');
	}, [token, isTemporary, pathname, router]);

	if (token && error && !member && !isTemporary) {
		return (
			<main className="page">
				<Failed error={error} retry={() => void refetch()} />
			</main>
		);
	}
	if (!token || !member || isTemporary) return <Loading />;

	const count = unread.data?.getUnreadNotificationCount ?? 0;
	const messageCount = messages.data?.getUnreadMessageCount ?? 0;
	const managed =
		member.memberType === 'UNIVERSITY_ADMIN'
			? manageLinks.filter((link) => member.memberPermissions.includes(link.need))
			: [];
	// Students and teachers see the Nexora logo only while they sign in.
	const isAdmin = member.memberType === 'SUPER_ADMIN' || member.memberType === 'UNIVERSITY_ADMIN';
	const isCurrent = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
	const home: PhoneLink = { href: '/', label: 'Home', icon: 'home' };
	const messagesTab: PhoneLink = { href: '/messages', label: 'Messages', icon: 'message', count: messageCount };
	const teacherMenu: PhoneLink[] = [
		{ href: '/courses', label: 'Subjects', icon: 'subjects' },
		{ href: '/notifications', label: 'Notifications', icon: 'bell', count },
		{ href: '/calendar', label: 'Calendar', icon: 'calendar' },
		{ href: '/account', label: 'Settings', icon: 'settings' },
	];
	const teacherTabs: PhoneLink[] = [
		home,
		{ href: '/submissions', label: 'Submitted', icon: 'inbox', count: work.data?.getNewSubmissionCount },
		{ href: '/todo', label: 'To-do', icon: 'todo' },
		{ href: '/assign', label: 'Assign', icon: 'addPage' },
		messagesTab,
	];
	const studentTabs: PhoneLink[] = [
		home,
		{ href: '/calendar', label: 'Calendar', icon: 'calendar' },
		{ href: '/todo', label: 'To-do', icon: 'todo' },
		{ href: '/notifications', label: 'Notifications', icon: 'bell', count },
		messagesTab,
	];
	const bell: PhoneLink = { href: '/notifications', label: 'Notifications', icon: 'bell', count };
	const account: PhoneLink = { href: '/account', label: 'Account', icon: 'person' };
	// The everyday pages of an administrator are at the bottom of a phone, the others in the menu.
	const isEveryday = ({ href }: PhoneLink) => ['/manage/courses', '/manage/people', '/manage/academics'].includes(href);
	const adminMenu: PhoneLink[] = [...managed.filter((link) => !isEveryday(link)), account];
	const adminTabs: PhoneLink[] = [home, ...managed.filter(isEveryday), bell];
	const subjectsLink: PhoneLink = { href: '/courses', label: 'Subjects', icon: 'subjects' };
	const phone: { menu: PhoneLink[]; tabs?: PhoneLink[]; quick?: PhoneLink } = isAdmin
		? hasNotifications
			? { menu: adminMenu, tabs: adminTabs }
			: { menu: [home, account] }
		: isTeacher
			? { menu: teacherMenu, tabs: teacherTabs, quick: subjectsLink }
			: { menu: studentMenu, tabs: studentTabs, quick: subjectsLink };
	const planner: PhoneLink[] = [
		{ href: '/calendar', label: 'Calendar', icon: 'calendar' },
		{ href: '/todo', label: 'To-do', icon: 'todo' },
	];
	const wide: PhoneLink[] = isAdmin
		? [home, ...managed]
		: isTeacher
			? [
					home,
					subjectsLink,
					{ href: '/submissions', label: 'Submitted', icon: 'inbox', count: work.data?.getNewSubmissionCount },
					{ href: '/assign', label: 'Assign', icon: 'addPage' },
					...planner,
					messagesTab,
				]
			: [
					home,
					subjectsLink,
					...planner,
					{ href: '/registration', label: 'Registration', icon: 'addPage' },
					{ href: '/record', label: 'Record', icon: 'record' },
					messagesTab,
				];
	const leave = () => {
		isLeaving.current = true;
		setToken(null);
	};
	return (
		<MemberContext value={member}>
			<a className="skip-link" href="#main">
				Skip to content
			</a>
			<Rail
				links={wide}
				bell={hasNotifications ? bell : undefined}
				hasLogo={isAdmin}
				isCurrent={isCurrent}
				onLeave={leave}
			/>
			<header className="topbar">
				<PhoneMenu links={phone.menu} isCurrent={isCurrent} onLeave={leave} />
				{isAdmin && (
					<Link className="topbar__logo" href="/">
						<Logo height={40} />
					</Link>
				)}
				{phone.quick && (
					<Link
						className="topbar__quick"
						href={phone.quick.href}
						aria-current={isCurrent(phone.quick.href) ? 'page' : undefined}
					>
						<Icon name={phone.quick.icon} />
						<span className="visually-hidden">
							{phone.quick.label}
							{!!phone.quick.count && `, ${phone.quick.count} unread`}
						</span>
						{!!phone.quick.count && <i className="topbar__dot" />}
					</Link>
				)}
			</header>
			<main id="main">{children}</main>
			{phone.tabs && <PhoneTabs links={phone.tabs} isCurrent={isCurrent} />}
		</MemberContext>
	);
}
