'use client';

import Link from 'next/link';
import { memberTypeNames } from '@/libs/config';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { Avatar } from '../common/Avatar';
import { Icon } from '../common/Icon';
import { Logo } from '../common/ui';
import { Unread, type PhoneLink } from './PhoneNav';

/** The menu at the left of a tablet and a computer. A tablet shows small names under the icons. */
export function Rail({
	links,
	bell,
	hasLogo,
	isCurrent,
	onLeave,
}: {
	links: PhoneLink[];
	bell?: PhoneLink;
	hasLogo: boolean;
	isCurrent: (href: string) => boolean;
	onLeave: () => void;
}) {
	const member = useMember();
	const images = useImages([member.memberImage]);
	const show = ({ href, label, icon, count }: PhoneLink) => (
		<Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
			<Icon name={icon} size={22} />
			<span>{label}</span>
			<Unread count={count} />
		</Link>
	);
	return (
		<header className="rail">
			{hasLogo && (
				<Link className="rail__logo" href="/">
					<Logo height={44} />
				</Link>
			)}
			<nav aria-label="Main">{links.map(show)}</nav>
			<div className="rail__foot">
				{bell && show(bell)}
				<button onClick={onLeave}>
					<Icon name="leave" size={22} />
					<span>Sign out</span>
				</button>
				<Link className="rail__person" href="/account" aria-current={isCurrent('/account') ? 'page' : undefined}>
					<Avatar name={member.memberFullName} src={images.get(member.memberImage)} size={40} />
					<span>
						<strong>{member.memberFullName}</strong>
						<small>{memberTypeNames[member.memberType]}</small>
					</span>
					<span className="visually-hidden">, account</span>
				</Link>
			</div>
		</header>
	);
}
