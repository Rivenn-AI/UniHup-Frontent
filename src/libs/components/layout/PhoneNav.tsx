'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { memberTypeNames } from '@/libs/config';
import { useImages } from '@/libs/hooks/useImages';
import { useMember } from '@/libs/hooks/useMember';
import { Avatar } from '../common/Avatar';
import { Icon, type IconName } from '../common/Icon';

export interface PhoneLink {
	href: string;
	label: string;
	icon: IconName;
	count?: number;
}
interface Props {
	links: PhoneLink[];
	isCurrent: (href: string) => boolean;
}

export function Unread({ count = 0 }: { count?: number }) {
	if (!count) return null;
	return (
		<b className="count">
			{count > 99 ? '99+' : count}
			<span className="visually-hidden"> new</span>
		</b>
	);
}

/** The button at the top left of a phone, and the panel it opens. */
export function PhoneMenu({ links, isCurrent, onLeave }: Props & { onLeave: () => void }) {
	const [isOpen, setOpen] = useState(false);
	const hasNews = links.some((link) => !!link.count);
	return (
		<>
			<button className="topbar__menu" aria-haspopup="dialog" onClick={() => setOpen(true)}>
				<Icon name="menu" />
				<span className="visually-hidden">Menu{hasNews && ', new notifications'}</span>
				{hasNews && <i className="topbar__dot" />}
			</button>
			{isOpen && <Drawer links={links} isCurrent={isCurrent} onLeave={onLeave} onClose={() => setOpen(false)} />}
		</>
	);
}

function Drawer({ links, isCurrent, onLeave, onClose }: Props & { onLeave: () => void; onClose: () => void }) {
	const member = useMember();
	const images = useImages([member.memberImage]);
	const dialog = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		element?.focus(); // the panel itself, so no button looks chosen when it opens
		return () => element?.close();
	}, []);
	return (
		<dialog
			ref={dialog}
			className="drawer"
			tabIndex={-1}
			aria-label="Menu"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => event.target === event.currentTarget && onClose()} // outside the panel
		>
			<div className="drawer__panel">
				<button className="drawer__close" onClick={onClose}>
					<Icon name="close" />
					<span className="visually-hidden">Close menu</span>
				</button>
				<div className="drawer__person">
					<Avatar name={member.memberFullName} src={images.get(member.memberImage)} size={72} />
					<p>
						<strong>{member.memberFullName}</strong>
						<span className="muted">
							{memberTypeNames[member.memberType]}, ID {member.memberNo}
						</span>
					</p>
				</div>
				<nav aria-label="Menu">
					{links.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							aria-current={isCurrent(link.href) ? 'page' : undefined}
							onClick={onClose}
						>
							<Icon name={link.icon} />
							{link.label}
							<Unread count={link.count} />
						</Link>
					))}
				</nav>
				<button className="drawer__leave" onClick={onLeave}>
					<Icon name="leave" />
					Log out
				</button>
			</div>
		</dialog>
	);
}

/** The glass bar at the bottom of a phone. A light plate slides to the page that is open. */
export function PhoneTabs({ links, isCurrent }: Props) {
	const place = links.findIndex(({ href }) => isCurrent(href));
	const style = { '--place': place, '--tabs': links.length } as React.CSSProperties;
	return (
		<nav className="dock" aria-label="Quick access" style={style}>
			{place >= 0 && <i className="dock__plate" />}
			{links.map(({ href, label, icon, count }) => (
				<Link key={href} href={href} aria-current={isCurrent(href) ? 'page' : undefined}>
					<span className="dock__icon">
						<Icon name={icon} />
						<Unread count={count} />
					</span>
					{label}
				</Link>
			))}
		</nav>
	);
}
