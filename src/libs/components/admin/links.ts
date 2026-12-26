import type { MemberPermission } from '@/libs/types';
import type { IconName } from '../common/Icon';

/** Administrator pages and the permission each one needs. */
export const manageLinks: { href: string; label: string; icon: IconName; need: MemberPermission }[] = [
	{ href: '/manage/courses', label: 'Subjects', icon: 'subjects', need: 'MANAGE_ACADEMICS' },
	{ href: '/manage/people', label: 'People', icon: 'people', need: 'MANAGE_MEMBERS' },
	{ href: '/manage/academics', label: 'Semesters', icon: 'calendar', need: 'MANAGE_ACADEMICS' },
	{ href: '/manage/structure', label: 'Structure', icon: 'structure', need: 'MANAGE_STRUCTURE' },
	{ href: '/manage/devices', label: 'Scanners', icon: 'scanner', need: 'MANAGE_DEVICES' },
	{ href: '/manage/settings', label: 'Settings', icon: 'settings', need: 'MANAGE_SETTINGS' },
	{ href: '/manage/history', label: 'History', icon: 'history', need: 'VIEW_AUDIT_LOGS' },
];
