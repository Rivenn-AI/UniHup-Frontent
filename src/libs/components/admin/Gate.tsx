'use client';

import { permissionNames } from '@/libs/config';
import { useMember } from '@/libs/hooks/useMember';
import type { MemberPermission } from '@/libs/types';
import { Empty } from '../common/ui';

/** Explains a closed page. The API checks every request again by itself. */
export function Gate({ need, children }: { need: MemberPermission | 'PLATFORM'; children: React.ReactNode }) {
	const { memberType, memberPermissions } = useMember();
	const isAllowed =
		need === 'PLATFORM'
			? memberType === 'SUPER_ADMIN'
			: memberType === 'UNIVERSITY_ADMIN' && memberPermissions.includes(need);
	if (isAllowed) return children;
	return (
		<div className="page">
			<Empty title="You do not have access to this page">
				{need !== 'PLATFORM' && memberType === 'UNIVERSITY_ADMIN' && (
					<p>It needs the permission &quot;{permissionNames[need]}&quot;. The platform owner can give it to you.</p>
				)}
			</Empty>
		</div>
	);
}
