'use client';

import { useMember } from '@/libs/hooks/useMember';
import { RoleGuide, rolesGuide } from '../common/RoleGuide';
import { Empty } from '../common/ui';
import { manageLinks } from './links';

/** Shows how a university gets from an empty page to its first lesson, one role at a time. */
export function Guide() {
	const { memberType, memberPermissions } = useMember();
	if (memberType !== 'UNIVERSITY_ADMIN') {
		return (
			<div className="page">
				<Empty title="You do not have access to this page" />
			</div>
		);
	}
	const canOpen = (href: string) =>
		manageLinks.some((link) => link.href === href && memberPermissions.includes(link.need));
	return (
		<div className="page">
			<div className="guide__head">
				<h1>From an empty page to the first lesson</h1>
				<p>Four people make a university work on Nexora. Choose one to see what they do.</p>
			</div>
			<RoleGuide parts={rolesGuide} start={1} canOpen={canOpen} />
		</div>
	);
}
