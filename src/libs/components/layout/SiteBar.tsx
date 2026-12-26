'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { memberTypeNames } from '@/libs/config';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { Logo } from '../common/ui';
import { Unread, type PhoneLink } from './PhoneNav';
import { ThemeSwitch } from './ThemeSwitch';

/** The menu of the platform owner, across the top of a tablet and a computer. */
export function SiteBar({
	links,
	isCurrent,
	onLeave,
}: {
	links: PhoneLink[];
	isCurrent: (href: string) => boolean;
	onLeave: () => void;
}) {
	const member = useMember();
	const profile = useRef<HTMLDivElement>(null);
	const images = useImages([member.memberImage]);
	return (
		<header className="sitebar">
			<div className="sitebar__row">
				<Link className="sitebar__logo" href="/">
					<Logo height={40} />
				</Link>
				<nav aria-label="Main">
					{links.map(({ href, label, count }) => (
						<Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
							{label}
							<Unread count={count} />
						</Link>
					))}
				</nav>
				<ThemeSwitch />
				<button className="sitebar__person" popoverTarget="profile" title={member.memberFullName}>
					<Avatar name={member.memberFullName} src={images.get(member.memberImage)} size={44} />
					<span className="visually-hidden">Profile</span>
				</button>
				<div className="profile" id="profile" popover="auto" ref={profile}>
					<p>
						<strong>{member.memberFullName}</strong>
						<span className="muted">
							{memberTypeNames[member.memberType]}, ID {member.memberNo}
						</span>
					</p>
					<Link href="/account" onClick={() => profile.current?.hidePopover()}>
						<Icon name="person" size={20} />
						Account
					</Link>
					<button onClick={onLeave}>
						<Icon name="leave" size={20} />
						Sign out
					</button>
				</div>
			</div>
		</header>
	);
}
